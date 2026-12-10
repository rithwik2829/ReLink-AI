import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getGeminiConfig } from "@/lib/env";

export const GEMINI_MODEL_COOKIE = "findr_gemini_model";

export const ALLOWED_GEMINI_MODELS = [
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash Lite",
    tagline: "Ultra-fast high-throughput multimodal (Free-tier friendly)",
  },
  {
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    tagline: "Fast balanced multimodal & agentic reasoning",
  },
  {
    id: "gemini-4-neon",
    label: "Gemini 4 Neon",
    tagline: "High-speed frontier intelligence",
  },
  {
    id: "gemini-4-carbon",
    label: "Gemini 4 Carbon",
    tagline: "Deepest multimodal verification reasoning",
  },
] as const;

const schema = z.object({
  model: z.enum([
    "gemini-3.5-flash-lite",
    "gemini-4-hydrogen",
    "gemini-4-neon",
    "gemini-4-carbon",
  ]),
});

export async function GET() {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(GEMINI_MODEL_COOKIE)?.value;
  const fallback = getGeminiConfig().visionModel;
  const active =
    ALLOWED_GEMINI_MODELS.find((m) => m.id === fromCookie)?.id ?? fallback;

  return NextResponse.json({
    activeModel: active,
    configured: Boolean(getGeminiConfig().apiKey),
    embeddingModel: getGeminiConfig().embeddingModel,
    models: ALLOWED_GEMINI_MODELS,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Unsupported Gemini model" }, { status: 400 });
  }

  const res = NextResponse.json({
    activeModel: parsed.data.model,
    configured: Boolean(getGeminiConfig().apiKey),
  });
  res.cookies.set(GEMINI_MODEL_COOKIE, parsed.data.model, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
