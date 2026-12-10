import { GoogleGenAI } from "@google/genai";
import { getGeminiConfig, isGeminiConfigured } from "@/lib/env";
import { questionLeaksSecret } from "@/lib/security/pii";
import type {
  ItemAttributes,
  ItemCategory,
  PublicItem,
  VerificationQuestion,
  VisionAnalysisResult,
} from "@/lib/types";

function getClient(): GoogleGenAI | null {
  const { apiKey } = getGeminiConfig();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 7_500,
      retryOptions: {
        attempts: 1,
      },
    },
  });
}

function buildModelCandidates(preferred?: string): string[] {
  const chosen = preferred?.trim() || getGeminiConfig().visionModel;
  // Always fall back once to gemini-3.5-flash-lite (fast Free-Tier model); avoid stalling on unavailable/0-quota models
  const ordered = chosen === "gemini-3.5-flash-lite" ? [chosen] : [chosen, "gemini-3.5-flash-lite"];
  return Array.from(new Set(ordered));
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isRetryableModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  return (
    status === 429 ||
    status === 503 ||
    status === 504 ||
    status === 404 ||
    msg.includes("high demand") ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("timeout")
  );
}

async function createInteractionWithFallback(
  ai: GoogleGenAI,
  preferredModel: string,
  params: {
    input: Parameters<GoogleGenAI["interactions"]["create"]>[0]["input"];
    response_format: Parameters<GoogleGenAI["interactions"]["create"]>[0]["response_format"];
  }
) {
  const candidates = buildModelCandidates(preferredModel);
  let lastError: unknown;

  for (let i = 0; i < candidates.length; i += 1) {
    const model = candidates[i];
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          store: false,
          input: params.input,
          response_format: params.response_format,
        }),
        7_500,
        `Gemini (${model})`
      );
      return { interaction, modelUsed: model };
    } catch (err) {
      lastError = err;
      if (i < candidates.length - 1 && isRetryableModelError(err)) {
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Gemini request failed");
}

function parseJsonOutput<T>(rawText: string | null | undefined, fallback: T): T {
  if (!rawText) return fallback;
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

export async function analyzeItemPhotoWithGemini(
  imageBase64: string,
  mimeType: "image/jpeg" | "image/png" | "image/webp",
  modelOverride?: string
): Promise<VisionAnalysisResult> {
  if (!isGeminiConfigured()) {
    return {
      configured: false,
      mode: "not_configured",
      message:
        "GEMINI_API_KEY is not configured. Enter item details manually — deterministic matching remains active.",
    };
  }

  const ai = getClient();
  const preferredModel = modelOverride?.trim() || getGeminiConfig().visionModel;
  if (!ai) {
    return {
      configured: false,
      mode: "not_configured",
      message: "Gemini client could not initialize.",
    };
  }

  const schema = {
    type: "object",
    properties: {
      category: {
        type: "string",
        enum: [
          "electronics",
          "keys",
          "wallet_bag",
          "clothing",
          "accessories",
          "books_notes",
          "id_card",
          "other",
        ],
      },
      titleSuggestion: { type: "string" },
      descriptionSuggestion: { type: "string" },
      containsSensitiveId: { type: "boolean" },
      attributes: {
        type: "object",
        properties: {
          color: { type: "string" },
          brand: { type: "string" },
          material: { type: "string" },
          distinguishingMarks: { type: "string" },
          visibleText: { type: "string" },
        },
        required: ["color", "brand", "material", "distinguishingMarks", "visibleText"],
      },
    },
    required: [
      "category",
      "titleSuggestion",
      "descriptionSuggestion",
      "containsSensitiveId",
      "attributes",
    ],
  };

  const prompt = [
    "You are the ReLink AI Vision Agent for a campus Lost & Found platform.",
    "Inspect the photo and extract objective physical attributes so an item can be matched.",
    "PRIVACY GUARDRAIL (CRITICAL): If this image shows an ID card, driver's license, passport, credit card, or student badge, set containsSensitiveId=true, set category='id_card', and DO NOT extract, transcribe, or store any personal names, ID numbers, dates of birth, barcodes, or addresses in any field (replace visibleText with '[REDACTED ID TEXT]').",
    "Keep titleSuggestion concise (<= 70 chars) and descriptionSuggestion factual without guessing hidden contents.",
  ].join(" ");

  const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");

  const { interaction, modelUsed } = await createInteractionWithFallback(ai, preferredModel, {
    input: [
      { type: "text", text: prompt },
      { type: "image", mime_type: mimeType, data: cleanBase64 },
    ],
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  });

  const parsed = parseJsonOutput<{
    category?: ItemCategory;
    titleSuggestion?: string;
    descriptionSuggestion?: string;
    containsSensitiveId?: boolean;
    attributes?: ItemAttributes;
  }>(interaction.output_text, {});

  const containsSensitiveId = Boolean(parsed.containsSensitiveId);

  return {
    configured: true,
    mode: "gemini",
    model: modelUsed,
    category: parsed.category ?? "other",
    titleSuggestion: parsed.titleSuggestion ?? "",
    descriptionSuggestion: parsed.descriptionSuggestion ?? "",
    containsSensitiveId,
    privacyNotice: containsSensitiveId
      ? "ID / sensitive card detected: personal text and identifiers were excluded by the Vision Privacy Shield."
      : undefined,
    attributes: {
      color: parsed.attributes?.color ?? "",
      brand: parsed.attributes?.brand ?? "",
      material: parsed.attributes?.material ?? "",
      distinguishingMarks: parsed.attributes?.distinguishingMarks ?? "",
      visibleText: containsSensitiveId
        ? "[REDACTED ID TEXT]"
        : parsed.attributes?.visibleText ?? "",
    },
  };
}

export async function embedItemWithGemini(
  textSummary: string,
  photoDataUrl?: string | null
): Promise<number[] | null> {
  if (!isGeminiConfigured()) return null;
  const ai = getClient();
  if (!ai) return null;
  const { embeddingModel } = getGeminiConfig();

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [{ text: textSummary }];

  if (photoDataUrl && photoDataUrl.startsWith("data:image/")) {
    const match = photoDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      });
    }
  }

  try {
    const response = await withTimeout(
      ai.models.embedContent({
        model: embeddingModel,
        contents: [{ role: "user", parts }],
        config: {
          outputDimensionality: 768,
        },
      }),
      6_000,
      "Gemini embedContent"
    );
    const values = response.embeddings?.[0]?.values;
    return Array.isArray(values) && values.length > 0 ? values : null;
  } catch {
    return null;
  }
}

export async function generateQuestionsWithGemini(
  foundItem: PublicItem,
  secretDetail: string
): Promise<VerificationQuestion[] | null> {
  if (!isGeminiConfigured()) return null;
  const ai = getClient();
  if (!ai) return null;
  const { reasoningModel } = getGeminiConfig();

  const schema = {
    type: "object",
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            prompt: { type: "string" },
            hint: { type: "string" },
            focus: { type: "string", enum: ["secret", "attribute", "context"] },
          },
          required: ["id", "prompt", "hint", "focus"],
        },
      },
    },
    required: ["questions"],
  };

  const instruction = [
    "You are the ReLink AI Ownership Verifier Agent.",
    "Create 3 targeted ownership-verification questions for a claimant trying to recover a found item.",
    "Use ids 'q-secret', 'q-attributes', and 'q-context' for the 3 questions.",
    "Question 'q-secret' MUST ask about private/non-visible contents or marks corresponding to the server-only detail WITHOUT revealing, quoting, or hinting at any specific nouns, brands, colors, or numbers from the secret answer.",
    `Public Found Title: ${foundItem.title}`,
    `Category: ${foundItem.category}`,
    `Public Description: ${foundItem.description}`,
    `SERVER-ONLY PRIVATE DETAIL (NEVER LEAK): ${secretDetail}`,
  ].join("\n");

  const { interaction } = await createInteractionWithFallback(ai, reasoningModel, {
    input: instruction,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  });

  const parsed = parseJsonOutput<{
    questions?: VerificationQuestion[];
  }>(interaction.output_text, {});

  if (!parsed.questions?.length) return null;

  // Hard security filter: drop any question that leaks a secret token and enforce canonical IDs
  const seenIds = new Set<string>();
  const safeQuestions = parsed.questions
    .slice(0, 4)
    .filter((q) => q.prompt && !questionLeaksSecret(q.prompt, secretDetail))
    .map((q, idx) => {
      const focus = q.focus ?? "secret";
      const baseId =
        focus === "secret"
          ? "q-secret"
          : focus === "attribute"
            ? "q-attributes"
            : "q-context";
      const id = !seenIds.has(baseId) ? baseId : `${baseId}-${idx + 1}`;
      seenIds.add(id);
      return {
        id,
        prompt: q.prompt.trim(),
        hint: q.hint?.trim() || "Provide specific details only the owner would know.",
        focus,
      };
    });

  return safeQuestions.length >= 2 ? safeQuestions : null;
}

export async function judgeAnswersWithGemini(
  questions: VerificationQuestion[],
  answers: { questionId: string; answer: string }[],
  foundItem: PublicItem,
  secretDetail: string
): Promise<{ score: number; feedback: string } | null> {
  if (!isGeminiConfigured()) return null;
  const ai = getClient();
  if (!ai) return null;
  const { reasoningModel } = getGeminiConfig();

  const schema = {
    type: "object",
    properties: {
      score: { type: "number" },
      feedback: { type: "string" },
    },
    required: ["score", "feedback"],
  };

  const qaPairs = questions.map((q) => {
    const ans = answers.find((a) => a.questionId === q.id)?.answer ?? "";
    return `Q (${q.focus}): ${q.prompt}\nClaimant Answer: ${ans}`;
  });

  const prompt = [
    "You are the ReLink AI Verification Judge. Grade how accurately the claimant's answers match the true item and the server-only finder secret.",
    "Return a score between 0.0 and 1.0 (1.0 = unmistakable match to private details; >= 0.75 = confident true owner; < 0.5 = mismatch or vague guess).",
    "CRITICAL PRIVACY RULE: Your feedback MUST NOT reveal, quote, or hint at the private detail if the claimant fails or partially misses.",
    `Found Item Title: ${foundItem.title}`,
    `Found Item Attributes: ${JSON.stringify(foundItem.attributes)}`,
    `SERVER-ONLY PRIVATE DETAIL: ${secretDetail}`,
    "Submitted Answers:",
    ...qaPairs,
  ].join("\n");

  const { interaction } = await createInteractionWithFallback(ai, reasoningModel, {
    input: prompt,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  });

  const parsed = parseJsonOutput<{
    score?: number;
    feedback?: string;
  }>(interaction.output_text, {});

  if (typeof parsed.score !== "number") return null;

  const clamped = Math.min(1, Math.max(0, Number(parsed.score.toFixed(3))));
  const feedback =
    parsed.feedback && !questionLeaksSecret(parsed.feedback, secretDetail)
      ? parsed.feedback
      : clamped >= 0.75
        ? "Ownership verification passed based on private item details."
        : "Your answers did not sufficiently match the finder's sealed verification detail.";

  return { score: clamped, feedback };
}
