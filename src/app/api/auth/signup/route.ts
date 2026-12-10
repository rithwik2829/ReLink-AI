import { NextRequest, NextResponse } from "next/server";
import {
  DEMO_ACTOR_COOKIE,
  DEMO_REGISTERED_ACTOR_ID,
  DEMO_SIGNUP_COOKIE,
  getSessionActor,
  type StoredDemoSignup,
} from "@/lib/auth/session";
import { CAMPUS_ZONES } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { checkRateLimit, getClientIpKey } from "@/lib/security/rate-limit";
import { createSupabaseAuthClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import { signupSchema } from "@/lib/validation";

export async function GET() {
  const actor = await getSessionActor();
  return NextResponse.json({
    mode: isSupabaseConfigured() ? "supabase" : "local-demo",
    actor,
  });
}

export async function POST(req: NextRequest) {
  const ipKey = getClientIpKey(req.headers, "signup");
  const rate = checkRateLimit(ipKey, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid signup details",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const validZone = CAMPUS_ZONES.find((z) => z.id === data.preferredZoneId);
  if (!validZone) {
    return NextResponse.json(
      { error: "Please choose a valid campus pickup zone." },
      { status: 400 }
    );
  }

  if (isSupabaseConfigured()) {
    const authClient = await createSupabaseAuthClient();
    const serviceClient = createSupabaseServiceClient();
    if (!authClient) {
      return NextResponse.json(
        { error: "Supabase Auth client is not initialized." },
        { status: 500 }
      );
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(req.url).origin;
    const emailRedirectTo = `${appUrl.replace(/\/$/, "")}/auth/callback?next=/signup`;

    if (data.authMethod === "sign_in") {
      const { data: signInData, error } = await authClient.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      if (error || !signInData.user) {
        return NextResponse.json(
          { error: error?.message ?? "Invalid email or password." },
          { status: 401 }
        );
      }
      const actor = await getSessionActor();
      return NextResponse.json({
        ok: true,
        mode: "supabase",
        actor,
        message: `Signed in as ${signInData.user.email}.`,
      });
    }

    const metadata = {
      display_name: data.fullName,
      campus_affiliation: data.campusAffiliation,
      department: data.department || "",
      campus_id_last4: data.campusIdLast4 || "",
      preferred_zone_id: validZone.id,
      notify_match_alerts: data.notifyMatchAlerts,
      notify_handoff_updates: data.notifyHandoffUpdates,
    };

    if (data.authMethod === "magic_link") {
      const { error } = await authClient.auth.signInWithOtp({
        email: data.email,
        options: {
          data: metadata,
          emailRedirectTo,
        },
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        {
          ok: true,
          mode: "supabase",
          magicLinkSent: true,
          message: `Magic link sent to ${data.email}. Check your inbox to complete sign-in.`,
        },
        { status: 200 }
      );
    }

    const { data: authData, error } = await authClient.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: metadata,
        emailRedirectTo,
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (authData.user && serviceClient) {
      const { error: extendedErr } = await serviceClient.from("profiles").upsert({
        id: authData.user.id,
        email: data.email,
        display_name: data.fullName,
        role: "user", // Always provision non-privileged user role on public signup
        is_demo: false,
        campus_affiliation: data.campusAffiliation,
        department: data.department || "",
        campus_id_last4: data.campusIdLast4 || "",
        preferred_zone_id: validZone.id,
        notify_match_alerts: data.notifyMatchAlerts,
        notify_handoff_updates: data.notifyHandoffUpdates,
      });

      if (extendedErr) {
        // Fallback when 002_profile_details.sql columns have not yet been applied
        await serviceClient.from("profiles").upsert({
          id: authData.user.id,
          email: data.email,
          display_name: data.fullName,
          role: "user",
          is_demo: false,
        });
      }
    }

    const actor = authData.session ? await getSessionActor() : undefined;
    return NextResponse.json(
      {
        ok: true,
        mode: "supabase",
        actor,
        needsEmailConfirmation: !authData.session,
        message: authData.session
          ? "Campus account created and signed in via Supabase Auth."
          : `Account created for ${data.email}. Confirm your email link to finish signing in.`,
      },
      { status: 201 }
    );
  }

  // Local Demo Mode: Store safe profile details only (never store password or full ID)
  const stored: StoredDemoSignup = {
    id: DEMO_REGISTERED_ACTOR_ID,
    fullName: data.fullName,
    email: data.email,
    profile: {
      campusAffiliation: data.campusAffiliation,
      department: data.department || "",
      campusIdLast4: data.campusIdLast4 || "",
      preferredZoneId: validZone.id,
      notifyMatchAlerts: data.notifyMatchAlerts,
      notifyHandoffUpdates: data.notifyHandoffUpdates,
      createdAt: new Date().toISOString(),
    },
  };

  const actor = {
    id: stored.id,
    name: `${stored.fullName} (Demo)`,
    email: stored.email,
    role: "user" as const,
    isDemo: true,
    authenticated: true,
    isRegisteredSignup: true,
    profile: stored.profile,
  };

  const res = NextResponse.json(
    {
      ok: true,
      mode: "local-demo",
      actor,
      message: "Local Demo profile created. Active for Lost/Found reporting and verification.",
    },
    { status: 201 }
  );

  res.cookies.set(DEMO_SIGNUP_COOKIE, JSON.stringify(stored), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  res.cookies.set(DEMO_ACTOR_COOKIE, DEMO_REGISTERED_ACTOR_ID, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}

export async function DELETE() {
  if (isSupabaseConfigured()) {
    const authClient = await createSupabaseAuthClient();
    if (authClient) {
      await authClient.auth.signOut();
    }
    return NextResponse.json({ ok: true, mode: "supabase" });
  }

  const res = NextResponse.json({ ok: true, mode: "local-demo" });
  res.cookies.delete(DEMO_SIGNUP_COOKIE);
  res.cookies.delete(DEMO_ACTOR_COOKIE);
  return res;
}
