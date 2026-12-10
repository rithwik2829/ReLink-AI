import { beforeEach, describe, expect, it } from "vitest";
import {
  orchestrateGetOrCreateChallenge,
  orchestrateItemSubmission,
  orchestrateSubmitVerification,
} from "@/lib/agents/orchestrator";
import type { SessionActor } from "@/lib/auth/session";
import { getRepository } from "@/lib/storage";

const OWNER_ACTOR: SessionActor = {
  id: "demo-user-alex",
  name: "Alex Rivera (Demo)",
  email: "alex.demo@campus.example",
  role: "user",
  isDemo: true,
  authenticated: true,
};

const FINDER_ACTOR: SessionActor = {
  id: "demo-user-sam",
  name: "Sam Chen (Demo)",
  email: "sam.demo@campus.example",
  role: "user",
  isDemo: true,
  authenticated: true,
};

describe("Match -> Verification -> Handoff Integration Flow", () => {
  beforeEach(async () => {
    // Keep integration suite isolated from local .env.local credentials
    delete process.env.GEMINI_API_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const repo = getRepository();
    if (repo.resetDemoState) {
      await repo.resetDemoState();
    }
  });

  it("matches lost and found reports, hides finder secret, enforces attempts, and unlocks handoff on pass", async () => {
    const now = Date.now();
    const lostSubmission = await orchestrateItemSubmission({
      actor: OWNER_ACTOR,
      type: "lost",
      title: "Charcoal Patagonia Backpack",
      category: "wallet_bag",
      description: "Lost my charcoal Patagonia 28L backpack near Engineering Quad benches.",
      attributes: {
        color: "Charcoal",
        brand: "Patagonia",
        material: "Nylon",
        distinguishingMarks: "Orange paracord pull on top zipper",
        visibleText: "Patagonia",
      },
      zoneId: "zone-eng-quad",
      pinX: 29,
      pinY: 37,
      occurredAt: new Date(now - 3 * 3_600_000).toISOString(),
    });

    const foundSubmission = await orchestrateItemSubmission({
      actor: FINDER_ACTOR,
      type: "found",
      title: "Dark Grey Patagonia Daypack",
      category: "wallet_bag",
      description: "Found a charcoal Patagonia backpack with orange zipper pull at Science Library.",
      attributes: {
        color: "Charcoal",
        brand: "Patagonia",
        material: "Nylon",
        distinguishingMarks: "Orange paracord pull on top zipper",
        visibleText: "Patagonia",
      },
      zoneId: "zone-sci-library",
      pinX: 44,
      pinY: 42,
      occurredAt: new Date(now - 1 * 3_600_000).toISOString(),
      secretDetail: "Silver scientific calculator and purple notebook inside front sleeve",
    });

    expect(foundSubmission.matches.length).toBeGreaterThanOrEqual(1);
    const match = foundSubmission.matches.find(
      (m) => m.lostItemId === lostSubmission.item.id
    );
    expect(match).toBeDefined();
    expect(match!.totalScore).toBeGreaterThanOrEqual(0.65);

    // Ensure public DTO never leaks the secret
    const serializedItem = JSON.stringify(foundSubmission.item);
    expect(serializedItem).not.toContain("scientific calculator");
    expect(serializedItem).not.toContain("purple notebook");

    // Start verification challenge and confirm questions do not leak secret
    const { challenge } = await orchestrateGetOrCreateChallenge(match!.id, OWNER_ACTOR);
    expect(challenge.questions.length).toBeGreaterThanOrEqual(3);
    const serializedQuestions = JSON.stringify(challenge.questions);
    expect(serializedQuestions).not.toContain("calculator");
    expect(serializedQuestions).not.toContain("purple");

    // Failed attempt increments counter without unlocking handoff
    const badAttempt = await orchestrateSubmitVerification(match!.id, OWNER_ACTOR, [
      { questionId: "q-secret", answer: "Just an empty bag with nothing inside" },
      { questionId: "q-attributes", answer: "Red leather bag" },
      { questionId: "q-context", answer: "Downtown" },
    ]);
    expect(badAttempt.passed).toBe(false);
    expect(badAttempt.handoff).toBeNull();
    expect(badAttempt.challenge.attemptsUsed).toBe(1);

    // Passing attempt unlocks safe staffed-desk handoff
    const goodAttempt = await orchestrateSubmitVerification(match!.id, OWNER_ACTOR, [
      {
        questionId: "q-secret",
        answer: "Silver scientific calculator and a purple notebook inside the front sleeve",
      },
      {
        questionId: "q-attributes",
        answer: "Charcoal Patagonia nylon backpack with orange paracord pull",
      },
      {
        questionId: "q-context",
        answer: "Engineering Quad a few hours ago",
      },
    ]);
    expect(goodAttempt.passed).toBe(true);
    expect(goodAttempt.handoff).not.toBeNull();
    expect(goodAttempt.handoff!.pickupCode).toMatch(/^RLK-/);

    // Agent timeline should record orchestrator, matcher, verifier, and handoff events
    const repo = getRepository();
    const events = await repo.listAgentEventsForItem(lostSubmission.item.id);
    const agentsSeen = new Set(events.map((e) => e.agent));
    expect(agentsSeen.has("orchestrator")).toBe(true);
    expect(agentsSeen.has("matcher")).toBe(true);
    expect(agentsSeen.has("verifier")).toBe(true);
    expect(agentsSeen.has("handoff")).toBe(true);
  });
});
