import { describe, expect, it } from "vitest";
import {
  computeCategoryScore,
  computeLocationScore,
  computeTextSimilarity,
  computeTimePlausibility,
  evaluateMatchPair,
} from "@/lib/matching/scorer";
import { questionLeaksSecret, redactPotentialIds } from "@/lib/security/pii";
import type { PublicItem } from "@/lib/types";

function makeItem(overrides: Partial<PublicItem>): PublicItem {
  const now = new Date().toISOString();
  return {
    id: "item-1",
    reporterId: "user-1",
    reporterName: "Tester (Demo)",
    type: "lost",
    status: "reported",
    title: "Matte Black Sony WH-1000XM5 Headphones",
    category: "electronics",
    description: "Black Sony wireless headphones inside charcoal hard zip case.",
    attributes: {
      color: "Black",
      brand: "Sony",
      material: "Plastic",
      distinguishingMarks: "Scuff on left hinge",
      visibleText: "SONY",
    },
    photoDataUrl: null,
    zoneId: "zone-eng-quad",
    pinX: 30,
    pinY: 38,
    occurredAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
    containsIdRedaction: false,
    isDemo: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("ReLink AI Deterministic Matching Engine", () => {
  it("scores matching lost and found items highly with transparent breakdown", () => {
    const now = Date.now();
    const lost = makeItem({
      id: "lost-1",
      type: "lost",
      occurredAt: new Date(now - 5 * 3_600_000).toISOString(),
      zoneId: "zone-eng-quad",
      pinX: 30,
      pinY: 38,
    });
    const found = makeItem({
      id: "found-1",
      type: "found",
      title: "Black Sony Headphones in Grey Case",
      description: "Found wireless black Sony headphones in a hard zip case near café.",
      occurredAt: new Date(now - 2 * 3_600_000).toISOString(),
      zoneId: "zone-sci-library",
      pinX: 42,
      pinY: 42,
    });

    const result = evaluateMatchPair(lost, found, { nowMs: now });
    expect(result.eligible).toBe(true);
    expect(result.totalScore).toBeGreaterThanOrEqual(0.75);
    expect(result.breakdown.categoryScore).toBe(1);
    expect(result.breakdown.timeScore).toBe(1);
    expect(result.breakdown.reasons.length).toBeGreaterThanOrEqual(3);
  });

  it("rejects matching when lost report date is in the future", () => {
    const now = Date.now();
    const futureLost = makeItem({
      type: "lost",
      occurredAt: new Date(now + 2 * 3_600_000).toISOString(),
    });
    const found = makeItem({
      type: "found",
      occurredAt: new Date(now + 3 * 3_600_000).toISOString(),
    });

    const timeCheck = computeTimePlausibility(futureLost.occurredAt, found.occurredAt, now);
    expect(timeCheck.plausible).toBe(false);

    const evaluation = evaluateMatchPair(futureLost, found, { nowMs: now });
    expect(evaluation.eligible).toBe(false);
    expect(evaluation.totalScore).toBe(0);
  });

  it("rejects matching when found timestamp precedes lost timestamp", () => {
    const now = Date.now();
    const lost = makeItem({
      type: "lost",
      occurredAt: new Date(now - 2 * 3_600_000).toISOString(),
    });
    const foundBeforeLost = makeItem({
      type: "found",
      occurredAt: new Date(now - 8 * 3_600_000).toISOString(),
    });

    const evaluation = evaluateMatchPair(lost, foundBeforeLost, { nowMs: now });
    expect(evaluation.eligible).toBe(false);
    expect(evaluation.totalScore).toBe(0);
  });

  it("differentiates unrelated items cleanly", () => {
    const lost = makeItem({
      type: "lost",
      title: "Teal Hydro Flask Bottle",
      category: "accessories",
      description: "32oz stainless steel teal water bottle with mountain sticker",
      attributes: { color: "Teal", brand: "Hydro Flask" },
    });
    const found = makeItem({
      type: "found",
      title: "Silver House Keys",
      category: "keys",
      description: "Two silver keys on a brass locker tag",
      attributes: { color: "Silver", brand: "Tile" },
    });

    expect(computeCategoryScore(lost.category, found.category)).toBe(0.45);
    expect(computeTextSimilarity(lost, found)).toBeLessThan(0.2);
  });

  it("awards higher proximity score for same zone than distant zone", () => {
    const sameZone = computeLocationScore(
      { zoneId: "zone-eng-quad", pinX: 28, pinY: 36 },
      { zoneId: "zone-eng-quad", pinX: 30, pinY: 37 }
    );
    const farZone = computeLocationScore(
      { zoneId: "zone-eng-quad", pinX: 28, pinY: 36 },
      { zoneId: "zone-athletics", pinX: 78, pinY: 68 }
    );
    expect(sameZone.score).toBeGreaterThan(farZone.score);
  });
});

describe("Privacy & PII Protections", () => {
  it("redacts ID-card number patterns from text", () => {
    const res = redactPotentialIds("Found student card #A12345678 and number 123456789012");
    expect(res.redacted).toBe(true);
    expect(res.sanitized).not.toContain("123456789012");
    expect(res.sanitized).toContain("[ID-REDACTED]");
  });

  it("flags verification questions that leak secret tokens", () => {
    const secret = "Two yellow Dunlop guitar picks inside the mesh pocket";
    expect(questionLeaksSecret("Are there Dunlop guitar picks inside?", secret)).toBe(true);
    expect(
      questionLeaksSecret("What specific private items are inside the inner pocket?", secret)
    ).toBe(false);
  });
});
