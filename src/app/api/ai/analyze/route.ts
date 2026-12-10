import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { GEMINI_MODEL_COOKIE } from "@/app/api/ai/model/route";
import { analyzeItemPhotoWithGemini } from "@/lib/ai/gemini";
import { checkRateLimit, getClientIpKey } from "@/lib/security/rate-limit";
import { analyzeImageSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(getClientIpKey(req.headers, "ai-analyze"), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a minute before analyzing another photo." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = analyzeImageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const cookieStore = await cookies();
    const preferredModel = cookieStore.get(GEMINI_MODEL_COOKIE)?.value;
    const result = await analyzeItemPhotoWithGemini(
      parsed.data.imageBase64,
      parsed.data.mimeType,
      preferredModel
    );

    if (!result.configured) {
      return NextResponse.json(result, { status: 503 });
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        mode: "not_configured",
        error: "Gemini vision request failed",
        message: err instanceof Error ? err.message : "Unknown AI error",
      },
      { status: 502 }
    );
  }
}
