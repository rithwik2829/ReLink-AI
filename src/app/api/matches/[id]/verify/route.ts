import { NextRequest, NextResponse } from "next/server";
import {
  orchestrateGetOrCreateChallenge,
  orchestrateSubmitVerification,
} from "@/lib/agents/orchestrator";
import { getSessionActor } from "@/lib/auth/session";
import { checkRateLimit, getClientIpKey } from "@/lib/security/rate-limit";
import { submitVerificationSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const actor = await getSessionActor();

  if (!actor.authenticated) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { challenge, match } = await orchestrateGetOrCreateChallenge(id, actor);
    return NextResponse.json({ challenge, matchStatus: match.status });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to initialize challenge";
    const status = msg.includes("NOT_FOUND") ? 404 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(getClientIpKey(req.headers, "verify-submit"), 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please pause before retrying." },
      { status: 429 }
    );
  }

  const actor = await getSessionActor();
  if (!actor.authenticated) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = submitVerificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide valid answers for all questions.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await orchestrateSubmitVerification(id, actor, parsed.data.answers);
    const statusCode = result.locked ? 429 : 200;
    return NextResponse.json(result, { status: statusCode });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Verification failed";
    const status = msg.includes("NOT_FOUND") ? 404 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
