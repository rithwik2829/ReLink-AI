import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getRepository } from "@/lib/storage";

export async function POST() {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Demo reset is only available in Local Demo Mode." },
      { status: 403 }
    );
  }

  const repo = getRepository();
  if (repo.resetDemoState) {
    await repo.resetDemoState();
  }
  return NextResponse.json({ ok: true, message: "Local Demo data reset to clean seed state." });
}
