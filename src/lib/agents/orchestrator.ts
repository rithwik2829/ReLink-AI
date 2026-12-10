import { embedItemWithGemini } from "@/lib/ai/gemini";
import { getThresholds, isGeminiConfigured } from "@/lib/env";
import { evaluateMatchPair } from "@/lib/matching/scorer";
import { redactPotentialIds } from "@/lib/security/pii";
import { getRepository } from "@/lib/storage";
import type {
  HandoffRecord,
  ItemAttributes,
  ItemCategory,
  ItemType,
  MatchRecord,
  VerificationChallengePublic,
} from "@/lib/types";
import type { SessionActor } from "@/lib/auth/session";
import { buildProposedHandoff } from "./handoff";
import { generateChallengeQuestions, gradeVerificationAnswers } from "./verifier";

export async function orchestrateItemSubmission(input: {
  actor: SessionActor;
  type: ItemType;
  title: string;
  category: ItemCategory;
  description: string;
  attributes: ItemAttributes;
  photoDataUrl?: string | null;
  zoneId: string;
  pinX: number;
  pinY: number;
  occurredAt: string;
  secretDetail?: string;
  containsIdRedaction?: boolean;
}) {
  const repo = getRepository();
  const { matchNotify } = getThresholds();

  // Enforce ID/PII redaction server-side on text fields too
  const titleCheck = redactPotentialIds(input.title);
  const descCheck = redactPotentialIds(input.description);
  const visCheck = redactPotentialIds(input.attributes?.visibleText ?? "");
  const hasIdRedaction = Boolean(
    input.containsIdRedaction ||
      input.category === "id_card" ||
      titleCheck.redacted ||
      descCheck.redacted ||
      visCheck.redacted
  );

  const sanitizedAttributes: ItemAttributes = {
    ...input.attributes,
    visibleText: visCheck.sanitized,
  };

  let embedding: number[] | null = null;
  if (isGeminiConfigured()) {
    const corpus = `${titleCheck.sanitized} ${input.category} ${descCheck.sanitized} ${Object.values(sanitizedAttributes).join(" ")}`;
    embedding = await embedItemWithGemini(corpus, input.photoDataUrl);
  }

  const item = await repo.createItem({
    item: {
      reporterId: input.actor.id,
      reporterName: input.actor.name,
      type: input.type,
      status: "reported",
      title: titleCheck.sanitized,
      category: input.category,
      description: descCheck.sanitized,
      attributes: sanitizedAttributes,
      photoDataUrl: input.photoDataUrl ?? null,
      zoneId: input.zoneId,
      pinX: input.pinX,
      pinY: input.pinY,
      occurredAt: new Date(input.occurredAt).toISOString(),
      containsIdRedaction: hasIdRedaction,
      isDemo: input.actor.isDemo,
    },
    secretDetail: input.type === "found" ? input.secretDetail : undefined,
    embedding,
  });

  await repo.addAgentEvent({
    itemId: item.id,
    matchId: null,
    agent: "orchestrator",
    action: `${input.type === "lost" ? "Lost" : "Found"} report ingested`,
    rationale:
      input.type === "found"
        ? "Validated submission and sealed finder-only secret server-side."
        : "Validated lost report and dispatched Matcher Agent.",
    mode: embedding ? "gemini" : "deterministic",
  });

  if (hasIdRedaction) {
    await repo.addAgentEvent({
      itemId: item.id,
      matchId: null,
      agent: "vision",
      action: "ID Privacy Shield applied",
      rationale: "Potential ID card or identifier patterns detected and redacted from public fields.",
      mode: isGeminiConfigured() ? "gemini" : "deterministic",
    });
  }

  // Run Matcher Agent against opposite-type open items
  const oppositeType: ItemType = input.type === "lost" ? "found" : "lost";
  const candidates = await repo.listItems({ type: oppositeType });
  const createdMatches: MatchRecord[] = [];

  for (const candidate of candidates) {
    if (candidate.status === "handed_over" || candidate.status === "closed") continue;

    const lostItem = input.type === "lost" ? item : candidate;
    const foundItem = input.type === "found" ? item : candidate;

    const [lostEmb, foundEmb] = await Promise.all([
      input.type === "lost" ? Promise.resolve(embedding) : repo.getItemEmbedding(lostItem.id),
      input.type === "found" ? Promise.resolve(embedding) : repo.getItemEmbedding(foundItem.id),
    ]);

    const evaluation = evaluateMatchPair(lostItem, foundItem, {
      lostEmbedding: lostEmb,
      foundEmbedding: foundEmb,
    });

    if (!evaluation.eligible || evaluation.totalScore < 0.35) {
      continue;
    }

    const match = await repo.upsertMatch({
      lostItemId: lostItem.id,
      foundItemId: foundItem.id,
      totalScore: evaluation.totalScore,
      scoreBreakdown: evaluation.breakdown,
      explanation: evaluation.explanation,
      status: "pending",
      isDemo: lostItem.isDemo || foundItem.isDemo,
    });

    createdMatches.push(match);

    if (evaluation.totalScore >= matchNotify) {
      if (lostItem.status === "reported") await repo.updateItemStatus(lostItem.id, "matched");
      if (foundItem.status === "reported") await repo.updateItemStatus(foundItem.id, "matched");

      const pct = Math.round(evaluation.totalScore * 100);
      const mode = evaluation.breakdown.embeddingScore !== null ? "gemini" : "deterministic";

      await repo.addAgentEvent({
        itemId: lostItem.id,
        matchId: match.id,
        agent: "matcher",
        action: `Strong match found (${pct}%)`,
        rationale: evaluation.explanation,
        mode,
      });

      await repo.addAgentEvent({
        itemId: foundItem.id,
        matchId: match.id,
        agent: "matcher",
        action: `Matched to lost report (${pct}%)`,
        rationale: evaluation.explanation,
        mode,
      });
    }
  }

  return { item, matches: createdMatches };
}

export async function orchestrateGetOrCreateChallenge(
  matchId: string,
  claimant: SessionActor
): Promise<{ challenge: VerificationChallengePublic; match: MatchRecord }> {
  const repo = getRepository();
  const match = await repo.getMatchById(matchId);
  if (!match) {
    throw new Error("MATCH_NOT_FOUND");
  }

  const existing = await repo.getChallengeByMatchId(matchId);
  if (existing) {
    return { challenge: existing, match };
  }

  const foundItem = await repo.getItemById(match.foundItemId);
  if (!foundItem) {
    throw new Error("ITEM_NOT_FOUND");
  }

  const secretDetail =
    (await repo.getItemSecret(foundItem.id)) ??
    foundItem.attributes?.distinguishingMarks ??
    foundItem.description;

  const { questions, mode } = await generateChallengeQuestions(foundItem, secretDetail);
  const { maxAttempts } = getThresholds();

  const challenge = await repo.upsertChallenge({
    matchId: match.id,
    claimantId: claimant.id,
    questions,
    attemptsUsed: 0,
    maxAttempts,
    cooldownUntil: null,
    lastScore: null,
    lastFeedback: null,
    status: "pending",
  });

  await repo.updateMatchStatus(match.id, "verifying");
  await repo.updateItemStatus(match.lostItemId, "verifying");
  await repo.updateItemStatus(match.foundItemId, "verifying");

  await repo.addAgentEvent({
    itemId: match.lostItemId,
    matchId: match.id,
    agent: "verifier",
    action: "Ownership challenge generated",
    rationale: `Generated ${questions.length} targeted questions from sealed finder details without leaking answers.`,
    mode,
  });

  return { challenge, match };
}

export async function orchestrateSubmitVerification(
  matchId: string,
  claimant: SessionActor,
  answers: { questionId: string; answer: string }[]
): Promise<{
  challenge: VerificationChallengePublic;
  passed: boolean;
  handoff: HandoffRecord | null;
  locked: boolean;
}> {
  const repo = getRepository();
  const { challenge, match } = await orchestrateGetOrCreateChallenge(matchId, claimant);
  const { verifierPass, cooldownMinutes } = getThresholds();

  // Server-side cooldown & attempt limit enforcement
  if (challenge.status === "passed") {
    const existingHandoff = await repo.getHandoffByMatchId(matchId);
    return { challenge, passed: true, handoff: existingHandoff, locked: false };
  }

  if (challenge.cooldownUntil && Date.now() < Date.parse(challenge.cooldownUntil)) {
    return { challenge, passed: false, handoff: null, locked: true };
  }

  // If cooldown expired, reset attempts window cleanly
  let currentAttempts = challenge.attemptsUsed;
  if (challenge.status === "locked" && (!challenge.cooldownUntil || Date.now() >= Date.parse(challenge.cooldownUntil))) {
    currentAttempts = 0;
  }

  if (currentAttempts >= challenge.maxAttempts) {
    const cooldownUntil = new Date(Date.now() + cooldownMinutes * 60_000).toISOString();
    const lockedChallenge = await repo.upsertChallenge({
      ...challenge,
      attemptsUsed: currentAttempts,
      cooldownUntil,
      status: "locked",
      lastFeedback: `Maximum ${challenge.maxAttempts} attempts reached. Cooldown active until ${new Date(cooldownUntil).toLocaleTimeString()}.`,
    });
    return { challenge: lockedChallenge, passed: false, handoff: null, locked: true };
  }

  const [foundItem, lostItem] = await Promise.all([
    repo.getItemById(match.foundItemId),
    repo.getItemById(match.lostItemId),
  ]);
  if (!foundItem || !lostItem) throw new Error("ITEM_NOT_FOUND");

  const secretDetail =
    (await repo.getItemSecret(foundItem.id)) ??
    foundItem.attributes?.distinguishingMarks ??
    foundItem.description;

  const judgment = await gradeVerificationAnswers(
    challenge.questions,
    answers,
    foundItem,
    lostItem,
    secretDetail
  );

  const nextAttempts = currentAttempts + 1;
  const passed = judgment.score >= verifierPass;
  const shouldLock = !passed && nextAttempts >= challenge.maxAttempts;
  const cooldownUntil = shouldLock
    ? new Date(Date.now() + cooldownMinutes * 60_000).toISOString()
    : null;

  const updatedChallenge = await repo.upsertChallenge({
    ...challenge,
    attemptsUsed: nextAttempts,
    cooldownUntil,
    lastScore: judgment.score,
    lastFeedback: shouldLock
      ? `${judgment.feedback} Attempt limit (${challenge.maxAttempts}) reached; ${cooldownMinutes}-minute cooldown started.`
      : judgment.feedback,
    status: passed ? "passed" : shouldLock ? "locked" : "failed",
  });

  await repo.addAgentEvent({
    itemId: lostItem.id,
    matchId: match.id,
    agent: "verifier",
    action: passed
      ? `Ownership verified (${Math.round(judgment.score * 100)}%)`
      : `Verification attempt ${nextAttempts}/${challenge.maxAttempts} (${Math.round(judgment.score * 100)}%)`,
    rationale: judgment.feedback,
    mode: judgment.mode,
  });

  if (!passed) {
    return { challenge: updatedChallenge, passed: false, handoff: null, locked: shouldLock };
  }

  // Unlock Handoff!
  await repo.updateMatchStatus(match.id, "verified");
  await repo.updateItemStatus(lostItem.id, "verified");
  await repo.updateItemStatus(foundItem.id, "verified");

  const zones = await repo.getCampusZones();
  const existingHandoff = await repo.getHandoffByMatchId(match.id);
  const handoff =
    existingHandoff ??
    (await repo.upsertHandoff(buildProposedHandoff(match.id, lostItem, foundItem, zones)));

  await repo.addAgentEvent({
    itemId: lostItem.id,
    matchId: match.id,
    agent: "handoff",
    action: `Safe handoff proposed at ${handoff.deskName}`,
    rationale: `Selected staffed daytime campus desk with pickup code ${handoff.pickupCode} and ID-check instructions.`,
    mode: "deterministic",
  });

  return { challenge: updatedChallenge, passed: true, handoff, locked: false };
}
