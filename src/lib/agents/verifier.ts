import {
  generateQuestionsWithGemini,
  judgeAnswersWithGemini,
} from "@/lib/ai/gemini";
import { CAMPUS_ZONES } from "@/lib/constants";
import { getThresholds, isGeminiConfigured } from "@/lib/env";
import { normalizeTextTokens } from "@/lib/matching/scorer";
import { questionLeaksSecret } from "@/lib/security/pii";
import type { PublicItem, VerificationQuestion } from "@/lib/types";

export function buildDeterministicQuestions(
  foundItem: PublicItem
): { questions: VerificationQuestion[]; mode: "deterministic" } {
  const questions: VerificationQuestion[] = [
    {
      id: "q-secret",
      prompt:
        "Describe the private, non-visible detail (such as contents inside a pocket/case, specific engraving, lockscreen/sticker, or hidden mark) that only the true owner would know.",
      hint: "Be as specific as possible about items inside or markings not mentioned in the public listing.",
      focus: "secret",
    },
    {
      id: "q-attributes",
      prompt: `Confirm the exact color, brand, and any exterior wear or marks on this ${foundItem.category.replace("_", " ")}.`,
      hint: "Mention brand, primary color, and any scratches, dents, or decals.",
      focus: "attribute",
    },
    {
      id: "q-context",
      prompt: "Where on campus and roughly when did you last have this item before losing it?",
      hint: "Name the campus building or area and approximate time window.",
      focus: "context",
    },
  ];

  return { questions, mode: "deterministic" };
}

export async function generateChallengeQuestions(
  foundItem: PublicItem,
  secretDetail: string
): Promise<{ questions: VerificationQuestion[]; mode: "gemini" | "deterministic" }> {
  if (isGeminiConfigured()) {
    try {
      const aiQuestions = await generateQuestionsWithGemini(foundItem, secretDetail);
      if (aiQuestions && aiQuestions.length >= 2) {
        const sanitized = aiQuestions.filter(
          (q) => !questionLeaksSecret(q.prompt, secretDetail)
        );
        if (sanitized.length >= 2) {
          return { questions: sanitized, mode: "gemini" };
        }
      }
    } catch {
      // Fall back to deterministic safe questions if Gemini errors
    }
  }

  return buildDeterministicQuestions(foundItem);
}

export function evaluateDeterministicAnswers(
  answers: { questionId: string; answer: string }[],
  foundItem: PublicItem,
  lostItem: PublicItem,
  secretDetail: string
): { score: number; feedback: string } {
  const combinedAnswers = answers.map((a) => a.answer).join(" ");
  const secretAnswer =
    answers.find((a) => a.questionId === "q-secret")?.answer ?? combinedAnswers;
  const attrAnswer =
    answers.find((a) => a.questionId === "q-attributes")?.answer ?? combinedAnswers;
  const ctxAnswer =
    answers.find((a) => a.questionId === "q-context")?.answer ?? combinedAnswers;

  // 1. Secret matching (65%)
  const secretTokens = Array.from(new Set(normalizeTextTokens(secretDetail)));
  const claimantSecretTokens = new Set(normalizeTextTokens(secretAnswer));
  const allClaimantTokens = new Set(
    normalizeTextTokens(answers.map((a) => a.answer).join(" "))
  );

  let secretHits = 0;
  for (const token of secretTokens) {
    if (claimantSecretTokens.has(token) || allClaimantTokens.has(token)) {
      secretHits += 1;
      continue;
    }
    for (const candidate of allClaimantTokens) {
      if (
        token.length >= 4 &&
        candidate.length >= 4 &&
        (token.startsWith(candidate) || candidate.startsWith(token))
      ) {
        secretHits += 0.8;
        break;
      }
    }
  }
  const secretRatio =
    secretTokens.length > 0 ? Math.min(1, secretHits / Math.max(2, secretTokens.length * 0.55)) : 0;

  // 2. Attribute check (20%)
  const expectedAttrTokens = normalizeTextTokens(
    [
      foundItem.attributes?.color ?? "",
      foundItem.attributes?.brand ?? "",
      foundItem.attributes?.material ?? "",
      foundItem.attributes?.distinguishingMarks ?? "",
    ].join(" ")
  );
  const attrTokensSet = new Set(normalizeTextTokens(`${attrAnswer} ${secretAnswer}`));
  let attrHits = 0;
  for (const tok of expectedAttrTokens) {
    if (attrTokensSet.has(tok)) attrHits += 1;
  }
  const attrRatio =
    expectedAttrTokens.length > 0
      ? Math.min(1, attrHits / Math.max(1, Math.min(4, expectedAttrTokens.length)))
      : 0.7;

  // 3. Context check (15%)
  const lostZone = CAMPUS_ZONES.find((z) => z.id === lostItem.zoneId)?.name ?? "";
  const foundZone = CAMPUS_ZONES.find((z) => z.id === foundItem.zoneId)?.name ?? "";
  const ctxTokens = new Set(normalizeTextTokens(ctxAnswer));
  const zoneTokens = normalizeTextTokens(`${lostZone} ${foundZone}`);
  const contextHit = zoneTokens.some((zt) => ctxTokens.has(zt)) ? 1 : ctxAnswer.trim().length >= 6 ? 0.5 : 0;

  const score = Math.min(
    1,
    Math.max(0, Number((secretRatio * 0.65 + attrRatio * 0.2 + contextHit * 0.15).toFixed(3)))
  );

  const { verifierPass } = getThresholds();
  const feedback =
    score >= verifierPass
      ? "Ownership verified: your description matched the sealed finder details and item traits."
      : "Verification did not reach the confidence threshold. Check specific interior contents or unique markings without guessing.";

  return { score, feedback };
}

export async function gradeVerificationAnswers(
  questions: VerificationQuestion[],
  answers: { questionId: string; answer: string }[],
  foundItem: PublicItem,
  lostItem: PublicItem,
  secretDetail: string
): Promise<{ score: number; feedback: string; mode: "gemini" | "deterministic" }> {
  if (isGeminiConfigured()) {
    try {
      const aiJudgment = await judgeAnswersWithGemini(
        questions,
        answers,
        foundItem,
        secretDetail
      );
      if (aiJudgment) {
        return { ...aiJudgment, mode: "gemini" };
      }
    } catch {
      // Fall back to deterministic server verification
    }
  }

  const det = evaluateDeterministicAnswers(answers, foundItem, lostItem, secretDetail);
  return { ...det, mode: "deterministic" };
}
