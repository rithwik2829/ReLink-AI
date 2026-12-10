import { NextResponse } from "next/server";
import { getSessionActor } from "@/lib/auth/session";
import { getConfigStatus } from "@/lib/env";

export async function GET() {
  const config = getConfigStatus();
  const actor = await getSessionActor();
  return NextResponse.json({
    ok: true,
    ...config,
    actor,
    timestamp: new Date().toISOString(),
  });
}
