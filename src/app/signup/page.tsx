import { SignupClient } from "@/components/signup-client";
import { getSessionActor } from "@/lib/auth/session";
import { CAMPUS_ZONES } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const actor = await getSessionActor();
  return (
    <SignupClient
      initialActor={actor}
      isSupabaseConfigured={isSupabaseConfigured()}
      zones={CAMPUS_ZONES}
    />
  );
}
