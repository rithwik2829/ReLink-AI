export interface ServiceConfigStatus {
  supabase: {
    configured: boolean;
    hasUrlAndAnonKey: boolean;
    projectHost?: string;
    mode: "supabase" | "local-demo";
    missingVars: string[];
  };
  gemini: {
    configured: boolean;
    visionModel: string;
    reasoningModel: string;
    embeddingModel: string;
  };
  thresholds: {
    matchNotify: number;
    verifierPass: number;
    maxAttempts: number;
    cooldownMinutes: number;
  };
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getGeminiConfig() {
  return {
    apiKey: process.env.GEMINI_API_KEY?.trim() || "",
    visionModel: process.env.GEMINI_VISION_MODEL?.trim() || "gemini-3.5-flash-lite",
    reasoningModel: process.env.GEMINI_REASONING_MODEL?.trim() || "gemini-3.5-flash-lite",
    embeddingModel: process.env.GEMINI_EMBEDDING_MODEL?.trim() || "gemini-embedding-2",
  };
}

export function getThresholds() {
  const matchNotify = Number(process.env.MATCH_NOTIFY_THRESHOLD ?? 0.62);
  const verifierPass = Number(process.env.VERIFIER_PASS_THRESHOLD ?? 0.75);
  const maxAttempts = Number(process.env.VERIFIER_MAX_ATTEMPTS ?? 3);
  const cooldownMinutes = Number(process.env.VERIFIER_COOLDOWN_MINUTES ?? 15);

  return {
    matchNotify: Number.isFinite(matchNotify) ? matchNotify : 0.62,
    verifierPass: Number.isFinite(verifierPass) ? verifierPass : 0.75,
    maxAttempts: Number.isFinite(maxAttempts) && maxAttempts > 0 ? maxAttempts : 3,
    cooldownMinutes: Number.isFinite(cooldownMinutes) && cooldownMinutes > 0 ? cooldownMinutes : 15,
  };
}

export function getConfigStatus(): ServiceConfigStatus {
  const missingSupabase: string[] = [];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) missingSupabase.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()) missingSupabase.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) missingSupabase.push("SUPABASE_SERVICE_ROLE_KEY");

  const gemini = getGeminiConfig();
  const thresholds = getThresholds();

  const urlRaw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonRaw = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  let projectHost: string | undefined;
  if (urlRaw) {
    try {
      projectHost = new URL(urlRaw).host;
    } catch {
      projectHost = undefined;
    }
  }

  return {
    supabase: {
      configured: missingSupabase.length === 0,
      hasUrlAndAnonKey: Boolean(urlRaw && anonRaw),
      projectHost,
      mode: missingSupabase.length === 0 ? "supabase" : "local-demo",
      missingVars: missingSupabase,
    },
    gemini: {
      configured: Boolean(gemini.apiKey),
      visionModel: gemini.visionModel,
      reasoningModel: gemini.reasoningModel,
      embeddingModel: gemini.embeddingModel,
    },
    thresholds,
  };
}
