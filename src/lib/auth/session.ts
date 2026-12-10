import { cookies } from "next/headers";
import { DEMO_ACTORS } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAuthClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import type { SignupProfileDetails, UserRole } from "@/lib/types";

export interface SessionActor {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isDemo: boolean;
  authenticated: boolean;
  isRegisteredSignup?: boolean;
  profile?: SignupProfileDetails;
}

export interface StoredDemoSignup {
  id: string;
  fullName: string;
  email: string;
  profile: SignupProfileDetails;
}

export const DEMO_ACTOR_COOKIE = "findr_demo_actor";
export const DEMO_SIGNUP_COOKIE = "findr_demo_signup";
export const DEMO_REGISTERED_ACTOR_ID = "demo-registered-user";

export function parseDemoSignupCookie(raw: string | undefined): StoredDemoSignup | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredDemoSignup>;
    if (!parsed?.id || !parsed?.fullName || !parsed?.email || !parsed?.profile) {
      return null;
    }
    return {
      id: String(parsed.id),
      fullName: String(parsed.fullName),
      email: String(parsed.email),
      profile: {
        campusAffiliation: parsed.profile.campusAffiliation ?? "Student",
        department: parsed.profile.department ?? "",
        campusIdLast4: parsed.profile.campusIdLast4 ?? "",
        preferredZoneId: parsed.profile.preferredZoneId ?? "zone-student-union",
        notifyMatchAlerts: Boolean(parsed.profile.notifyMatchAlerts ?? true),
        notifyHandoffUpdates: Boolean(parsed.profile.notifyHandoffUpdates ?? true),
        createdAt: parsed.profile.createdAt,
      },
    };
  } catch {
    return null;
  }
}

export async function getRegisteredDemoSignup(): Promise<StoredDemoSignup | null> {
  const cookieStore = await cookies();
  return parseDemoSignupCookie(cookieStore.get(DEMO_SIGNUP_COOKIE)?.value);
}

export async function getSessionActor(): Promise<SessionActor> {
  if (isSupabaseConfigured()) {
    const authClient = await createSupabaseAuthClient();
    const serviceClient = createSupabaseServiceClient();
    if (authClient) {
      const {
        data: { user },
      } = await authClient.auth.getUser();
      if (user) {
        let role: UserRole = "user";
        let displayName =
          (user.user_metadata?.display_name as string | undefined) ||
          user.email?.split("@")[0] ||
          "Campus User";

        if (serviceClient) {
          const { data: profile } = await serviceClient
            .from("profiles")
            .select("role,display_name")
            .eq("id", user.id)
            .maybeSingle();
          if (profile) {
            role = (profile.role as UserRole) ?? "user";
            displayName = String(profile.display_name || displayName);
          }
        }

        return {
          id: user.id,
          name: displayName,
          email: user.email ?? "",
          role,
          isDemo: false,
          authenticated: true,
          isRegisteredSignup: true,
          profile: {
            campusAffiliation:
              (user.user_metadata?.campus_affiliation as SignupProfileDetails["campusAffiliation"]) ??
              "Student",
            department: (user.user_metadata?.department as string | undefined) ?? "",
            campusIdLast4: (user.user_metadata?.campus_id_last4 as string | undefined) ?? "",
            preferredZoneId:
              (user.user_metadata?.preferred_zone_id as string | undefined) ?? "zone-student-union",
            notifyMatchAlerts: Boolean(user.user_metadata?.notify_match_alerts ?? true),
            notifyHandoffUpdates: Boolean(user.user_metadata?.notify_handoff_updates ?? true),
            createdAt: user.created_at,
          },
        };
      }
    }

    return {
      id: "anonymous",
      name: "Guest",
      email: "",
      role: "user",
      isDemo: false,
      authenticated: false,
    };
  }

  // Local Demo Mode (clearly labelled Demo; never used when Supabase is configured)
  const cookieStore = await cookies();
  const actorId = cookieStore.get(DEMO_ACTOR_COOKIE)?.value;
  const registered = parseDemoSignupCookie(cookieStore.get(DEMO_SIGNUP_COOKIE)?.value);

  if (actorId === DEMO_REGISTERED_ACTOR_ID && registered) {
    return {
      id: registered.id,
      name: `${registered.fullName} (Demo)`,
      email: registered.email,
      role: "user",
      isDemo: true,
      authenticated: true,
      isRegisteredSignup: true,
      profile: registered.profile,
    };
  }

  const matched = DEMO_ACTORS.find((a) => a.id === actorId) ?? DEMO_ACTORS[0];

  return {
    id: matched.id,
    name: matched.name,
    email: matched.email,
    role: matched.role,
    isDemo: true,
    authenticated: true,
  };
}
