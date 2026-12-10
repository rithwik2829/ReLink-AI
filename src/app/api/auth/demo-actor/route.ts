import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_ACTOR_COOKIE,
  DEMO_REGISTERED_ACTOR_ID,
  getRegisteredDemoSignup,
  getSessionActor,
} from "@/lib/auth/session";
import { DEMO_ACTORS } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import type { DemoActor } from "@/lib/types";

const switchSchema = z.object({
  actorId: z.string().min(1),
});

async function buildAvailableActors(): Promise<DemoActor[]> {
  if (isSupabaseConfigured()) return [];
  const registered = await getRegisteredDemoSignup();
  if (!registered) return DEMO_ACTORS;

  return [
    ...DEMO_ACTORS,
    {
      id: DEMO_REGISTERED_ACTOR_ID,
      name: `${registered.fullName} (Demo)`,
      email: registered.email,
      role: "user",
      label: `Demo Account — ${registered.fullName}`,
      isDemo: true,
    },
  ];
}

export async function GET() {
  const [actor, availableActors] = await Promise.all([
    getSessionActor(),
    buildAvailableActors(),
  ]);
  return NextResponse.json({
    isDemoMode: !isSupabaseConfigured(),
    actor,
    availableActors,
  });
}

export async function POST(req: NextRequest) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Demo actor switching is disabled when Supabase Auth is configured." },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = switchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid actorId" }, { status: 400 });
  }

  const availableActors = await buildAvailableActors();
  const target = availableActors.find((a) => a.id === parsed.data.actorId);
  if (!target) {
    return NextResponse.json({ error: "Unknown demo actor" }, { status: 404 });
  }

  const res = NextResponse.json({ actor: target });
  res.cookies.set(DEMO_ACTOR_COOKIE, target.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
