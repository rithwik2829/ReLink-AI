import { CAMPUS_ZONES } from "@/lib/constants";
import type { ItemCategory, PublicItem, ScoreBreakdown } from "@/lib/types";

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "in", "on", "at", "near", "by", "with", "of",
  "for", "to", "from", "my", "i", "it", "is", "was", "left", "lost", "found",
  "item", "please", "help", "inside", "around", "about", "this", "that",
]);

const RELATED_CATEGORIES: Record<ItemCategory, ItemCategory[]> = {
  electronics: ["accessories", "wallet_bag"],
  keys: ["accessories", "wallet_bag"],
  wallet_bag: ["id_card", "accessories", "keys"],
  clothing: ["accessories"],
  accessories: ["electronics", "keys", "wallet_bag", "clothing"],
  books_notes: ["wallet_bag"],
  id_card: ["wallet_bag"],
  other: [],
};

export function normalizeTextTokens(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function buildItemCorpus(item: PublicItem): string {
  const attrs = item.attributes || {};
  return [
    item.title,
    item.description,
    attrs.color ?? "",
    attrs.brand ?? "",
    attrs.material ?? "",
    attrs.distinguishingMarks ?? "",
    attrs.visibleText ?? "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function computeTextSimilarity(a: PublicItem, b: PublicItem): number {
  const tokensA = new Set(normalizeTextTokens(buildItemCorpus(a)));
  const tokensB = new Set(normalizeTextTokens(buildItemCorpus(b)));

  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) {
      overlap += 1;
    } else {
      // Partial stem/prefix match for words >= 4 chars (e.g., headphone/headphones)
      for (const other of tokensB) {
        if (
          token.length >= 4 &&
          other.length >= 4 &&
          (token.startsWith(other) || other.startsWith(token))
        ) {
          overlap += 0.75;
          break;
        }
      }
    }
  }

  const unionSize = tokensA.size + tokensB.size - Math.min(overlap, tokensA.size, tokensB.size);
  const jaccard = unionSize > 0 ? overlap / unionSize : 0;
  const containment = overlap / Math.min(tokensA.size, tokensB.size);

  // Blend Jaccard and containment so short lost descriptions can match richer found descriptions
  const base = 0.45 * jaccard + 0.55 * containment;

  // Color & Brand bonus when explicitly filled
  let bonus = 0;
  const colorA = a.attributes?.color?.trim().toLowerCase();
  const colorB = b.attributes?.color?.trim().toLowerCase();
  if (colorA && colorB && (colorA.includes(colorB) || colorB.includes(colorA))) {
    bonus += 0.08;
  }
  const brandA = a.attributes?.brand?.trim().toLowerCase();
  const brandB = b.attributes?.brand?.trim().toLowerCase();
  if (brandA && brandB && (brandA.includes(brandB) || brandB.includes(brandA))) {
    bonus += 0.1;
  }

  return Math.min(1, Math.max(0, Number((base + bonus).toFixed(4))));
}

export function computeCategoryScore(a: ItemCategory, b: ItemCategory): number {
  if (a === b) return 1;
  if (RELATED_CATEGORIES[a]?.includes(b)) return 0.45;
  return 0.05;
}

export function computeLocationScore(
  a: Pick<PublicItem, "zoneId" | "pinX" | "pinY">,
  b: Pick<PublicItem, "zoneId" | "pinX" | "pinY">
): { score: number; distanceMetersEstimate: number } {
  const zoneA = CAMPUS_ZONES.find((z) => z.id === a.zoneId);
  const zoneB = CAMPUS_ZONES.find((z) => z.id === b.zoneId);

  const ax = Number.isFinite(a.pinX) ? a.pinX : (zoneA?.mapX ?? 50);
  const ay = Number.isFinite(a.pinY) ? a.pinY : (zoneA?.mapY ?? 50);
  const bx = Number.isFinite(b.pinX) ? b.pinX : (zoneB?.mapX ?? 50);
  const by = Number.isFinite(b.pinY) ? b.pinY : (zoneB?.mapY ?? 50);

  const distUnits = Math.hypot(ax - bx, ay - by);
  const distanceMetersEstimate = Math.round(distUnits * 12);

  let score = Math.exp(-distUnits / 36);
  if (a.zoneId === b.zoneId) {
    score = Math.max(score, 0.88);
  }

  return {
    score: Math.min(1, Math.max(0.05, Number(score.toFixed(4)))),
    distanceMetersEstimate,
  };
}

export function computeTimePlausibility(
  lostOccurredAt: string,
  foundOccurredAt: string,
  referenceNowMs: number = Date.now()
): { plausible: boolean; score: number; deltaHours: number; reason: string } {
  const lostMs = Date.parse(lostOccurredAt);
  const foundMs = Date.parse(foundOccurredAt);

  if (Number.isNaN(lostMs) || Number.isNaN(foundMs)) {
    return {
      plausible: false,
      score: 0,
      deltaHours: 0,
      reason: "Invalid lost or found timestamp.",
    };
  }

  const CLOCK_SKEW_MS = 5 * 60 * 1000;

  // A found report must not match a lost report whose date is in the future
  if (lostMs > referenceNowMs + CLOCK_SKEW_MS) {
    return {
      plausible: false,
      score: 0,
      deltaHours: Number(((foundMs - lostMs) / 3_600_000).toFixed(2)),
      reason: "Lost report timestamp is in the future and cannot match an existing found item.",
    };
  }

  if (foundMs < lostMs - CLOCK_SKEW_MS) {
    return {
      plausible: false,
      score: 0,
      deltaHours: Number(((foundMs - lostMs) / 3_600_000).toFixed(2)),
      reason: "Found timestamp precedes the reported lost timestamp.",
    };
  }

  const deltaHours = Math.max(0, (foundMs - lostMs) / 3_600_000);

  let score = 0.2;
  if (deltaHours <= 4) score = 1.0;
  else if (deltaHours <= 24) score = 0.9;
  else if (deltaHours <= 72) score = 0.75;
  else if (deltaHours <= 168) score = 0.55;
  else if (deltaHours <= 720) score = 0.35;

  return {
    plausible: true,
    score,
    deltaHours: Number(deltaHours.toFixed(2)),
    reason: `Found ${deltaHours.toFixed(1)}h after item was reported lost.`,
  };
}

export function cosineSimilarity(vecA?: number[] | null, vecB?: number[] | null): number | null {
  if (!vecA || !vecB || vecA.length === 0 || vecA.length !== vecB.length) {
    return null;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return null;
  const raw = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  return Math.min(1, Math.max(0, Number(raw.toFixed(4))));
}

export interface MatchEvaluation {
  eligible: boolean;
  totalScore: number;
  breakdown: ScoreBreakdown;
  explanation: string;
}

export function evaluateMatchPair(
  lostItem: PublicItem,
  foundItem: PublicItem,
  options?: {
    lostEmbedding?: number[] | null;
    foundEmbedding?: number[] | null;
    nowMs?: number;
  }
): MatchEvaluation {
  const time = computeTimePlausibility(
    lostItem.occurredAt,
    foundItem.occurredAt,
    options?.nowMs ?? Date.now()
  );

  const textScore = computeTextSimilarity(lostItem, foundItem);
  const categoryScore = computeCategoryScore(lostItem.category, foundItem.category);
  const location = computeLocationScore(lostItem, foundItem);
  const embeddingScore = cosineSimilarity(options?.lostEmbedding, options?.foundEmbedding);

  if (!time.plausible) {
    return {
      eligible: false,
      totalScore: 0,
      breakdown: {
        textScore,
        categoryScore,
        locationScore: location.score,
        timeScore: 0,
        embeddingScore,
        weights: { text: 0.45, category: 0.25, location: 0.15, time: 0.15 },
        distanceMetersEstimate: location.distanceMetersEstimate,
        timeDeltaHours: time.deltaHours,
        reasons: [time.reason],
      },
      explanation: time.reason,
    };
  }

  const hasEmbeddings = embeddingScore !== null;
  const weights = hasEmbeddings
    ? { embedding: 0.35, text: 0.25, category: 0.15, location: 0.15, time: 0.1 }
    : { text: 0.45, category: 0.25, location: 0.15, time: 0.15 };

  const rawTotal = hasEmbeddings
    ? (embeddingScore ?? 0) * 0.35 +
      textScore * 0.25 +
      categoryScore * 0.15 +
      location.score * 0.15 +
      time.score * 0.1
    : textScore * 0.45 +
      categoryScore * 0.25 +
      location.score * 0.15 +
      time.score * 0.15;

  const totalScore = Math.min(1, Math.max(0, Number(rawTotal.toFixed(4))));

  const zoneLost = CAMPUS_ZONES.find((z) => z.id === lostItem.zoneId)?.name ?? lostItem.zoneId;
  const zoneFound = CAMPUS_ZONES.find((z) => z.id === foundItem.zoneId)?.name ?? foundItem.zoneId;

  const reasons: string[] = [
    `Description & trait overlap: ${Math.round(textScore * 100)}%`,
    categoryScore === 1
      ? `Exact category match (${lostItem.category.replace("_", " ")})`
      : `Related category score: ${Math.round(categoryScore * 100)}%`,
    lostItem.zoneId === foundItem.zoneId
      ? `Same campus zone (${zoneLost})`
      : `~${location.distanceMetersEstimate}m between ${zoneLost} and ${zoneFound}`,
    time.reason,
  ];

  if (hasEmbeddings && embeddingScore !== null) {
    reasons.unshift(`Gemini multimodal embedding similarity: ${Math.round(embeddingScore * 100)}%`);
  }

  return {
    eligible: true,
    totalScore,
    breakdown: {
      textScore,
      categoryScore,
      locationScore: location.score,
      timeScore: time.score,
      embeddingScore,
      weights,
      distanceMetersEstimate: location.distanceMetersEstimate,
      timeDeltaHours: time.deltaHours,
      reasons,
    },
    explanation: reasons.join(" • "),
  };
}
