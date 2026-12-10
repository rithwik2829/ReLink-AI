import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/signup";
  const next = rawNext.startsWith("/") ? rawNext : "/signup";

  if (code) {
    const authClient = await createSupabaseAuthClient();
    if (authClient) {
      const { error } = await authClient.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${next}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/signup?authError=callback_failed`);
}
