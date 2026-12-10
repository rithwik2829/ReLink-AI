"use client";

import {
  ArrowLeft,
  Bell,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { SessionActor } from "@/lib/auth/session";
import type { CampusZone, SignupProfileDetails } from "@/lib/types";
import { cn } from "@/lib/utils";

const AFFILIATIONS: SignupProfileDetails["campusAffiliation"][] = [
  "Student",
  "Faculty / Researcher",
  "Campus Staff",
  "Visitor",
];

export function SignupClient({
  initialActor,
  isSupabaseConfigured,
  zones,
}: {
  initialActor: SessionActor;
  isSupabaseConfigured: boolean;
  zones: CampusZone[];
}) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [actor, setActor] = React.useState<SessionActor>(initialActor);
  const [authMethod, setAuthMethod] = React.useState<"password" | "magic_link" | "sign_in">(
    "password"
  );
  const [fullName, setFullName] = React.useState(
    initialActor.isRegisteredSignup ? initialActor.name.replace(/\s*\(Demo\)$/, "") : ""
  );
  const [email, setEmail] = React.useState(
    initialActor.isRegisteredSignup ? initialActor.email : ""
  );
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [campusAffiliation, setCampusAffiliation] = React.useState<
    SignupProfileDetails["campusAffiliation"]
  >(initialActor.profile?.campusAffiliation ?? "Student");
  const [department, setDepartment] = React.useState(initialActor.profile?.department ?? "");
  const [campusIdLast4, setCampusIdLast4] = React.useState(
    initialActor.profile?.campusIdLast4 ?? ""
  );
  const [preferredZoneId, setPreferredZoneId] = React.useState(
    initialActor.profile?.preferredZoneId ?? "zone-student-union"
  );
  const [notifyMatchAlerts, setNotifyMatchAlerts] = React.useState(
    initialActor.profile?.notifyMatchAlerts ?? true
  );
  const [notifyHandoffUpdates, setNotifyHandoffUpdates] = React.useState(
    initialActor.profile?.notifyHandoffUpdates ?? true
  );

  const [submitting, setSubmitting] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const preferredZone = zones.find((z) => z.id === preferredZoneId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          campusAffiliation,
          department,
          campusIdLast4,
          preferredZoneId,
          notifyMatchAlerts,
          notifyHandoffUpdates,
          authMethod,
          password,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error ?? "Unable to save signup details.";
        setErrorMessage(msg);
        pushToast({ title: "Signup check failed", description: msg, tone: "error" });
        return;
      }

      if (data?.actor) {
        setActor(data.actor as SessionActor);
      }
      setPassword("");
      setSuccessMessage(data?.message ?? "Account signup details saved.");
      pushToast({
        title: isSupabaseConfigured ? "Campus account created" : "Demo account created",
        description: data?.message ?? "Your profile details are now active.",
        tone: "success",
      });

      // Notify AppShell header to refresh session status cleanly
      window.dispatchEvent(new Event("findr-auth-updated"));
      router.refresh();
    } catch {
      const msg = "Network error while creating account.";
      setErrorMessage(msg);
      pushToast({ title: "Network error", description: msg, tone: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await fetch("/api/auth/signup", { method: "DELETE" });
      if (res.ok) {
        const healthRes = await fetch("/api/auth/signup", { cache: "no-store" });
        if (healthRes.ok) {
          const refreshed = (await healthRes.json()) as { actor?: SessionActor };
          if (refreshed.actor) setActor(refreshed.actor);
        }
        setFullName("");
        setEmail("");
        setDepartment("");
        setCampusIdLast4("");
        pushToast({
          title: "Signed out of custom account",
          description: isSupabaseConfigured
            ? "Signed out from Supabase session."
            : "Restored preset Demo identity.",
          tone: "info",
        });
        window.dispatchEvent(new Event("findr-auth-updated"));
        router.refresh();
      }
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E4538] transition-colors hover:text-[#C85A32] dark:text-[#E2C8BA] dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Recovery Hub
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Badge variant={isSupabaseConfigured ? "emerald" : "amber"}>
              <UserPlus className="h-3 w-3" />
              {isSupabaseConfigured
                ? "Supabase Campus Authentication"
                : "Local Demo Account Registration"}
            </Badge>
            <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#2C150E] sm:text-4xl dark:text-[#FAF6F0]">
              Campus Sign Up &amp; Profile Details
            </h1>
            <p className="max-w-2xl text-sm text-[#6E4538] dark:text-[#E2C8BA]/85">
              {isSupabaseConfigured
                ? "Create your campus recovery account using email/password or a one-click magic link."
                : "Supabase credentials are not configured, so creating an account registers an isolated Local Demo profile with your name, campus affiliation, and pickup preferences."}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Signup Form Card */}
        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>Signup Details</CardTitle>
                  <CardDescription>
                    Private details stay server-side; only your display name appears on reports.
                  </CardDescription>
                </div>

                {/* Apple iOS segmented auth method selector */}
                <div className="inline-flex rounded-full border border-[#C85A32]/25 bg-white/60 p-1 backdrop-blur-xl dark:border-[#E8A284]/25 dark:bg-[#24110B]/70">
                  {(
                    [
                      { id: "password", label: "Password" },
                      { id: "magic_link", label: "Magic Link" },
                      ...(isSupabaseConfigured ? ([{ id: "sign_in", label: "Sign In" }] as const) : []),
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setAuthMethod(mode.id)}
                      className={cn(
                        "rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                        authMethod === mode.id
                          ? "bg-gradient-to-r from-[#C85A32] to-[#D96B43] text-[#FAF6F0] shadow-sm"
                          : "text-[#6E4538] hover:text-[#2C150E] dark:text-[#E2C8BA] dark:hover:text-white"
                      )}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className={cn("grid gap-4", authMethod === "sign_in" ? "sm:grid-cols-1" : "sm:grid-cols-2")}>
                  {authMethod !== "sign_in" && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="signup-fullname"
                        className="text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]"
                      >
                        Full Name *
                      </label>
                      <Input
                        id="signup-fullname"
                        name="fullName"
                        required
                        placeholder="e.g., Maya Lin"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="signup-email"
                      className="text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]"
                    >
                      Campus Email *
                    </label>
                    <Input
                      id="signup-email"
                      name="email"
                      type="email"
                      required
                      placeholder="e.g., maya.lin@campus.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {authMethod !== "magic_link" ? (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="signup-password"
                      className="text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]"
                    >
                      Password *
                    </label>
                    <div className="relative">
                      <Input
                        id="signup-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        placeholder="Minimum 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute top-2.5 right-3 text-[#6E4538] transition-colors hover:text-[#C85A32] dark:text-[#E2C8BA] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-[11px] text-[#6E4538]/85 dark:text-[#E2C8BA]/75">
                      {isSupabaseConfigured
                        ? "Handled securely by Supabase Auth over HTTPS."
                        : "Validated server-side and never written to cookies or local disk in Demo Mode."}
                    </p>
                  </div>
                ) : (
                  <div className="liquid-glass-subtle flex items-start gap-3 rounded-2xl p-3.5 text-xs text-[#6E4538] dark:text-[#E2C8BA]">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
                    <p>
                      {isSupabaseConfigured
                        ? "We will send a passwordless one-time sign-in link directly to your campus inbox."
                        : "Magic Link email delivery requires Supabase Auth credentials. Submitting in Local Demo Mode activates your Demo profile directly."}
                    </p>
                  </div>
                )}

                {/* Campus Affiliation */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]">
                    Campus Affiliation *
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {AFFILIATIONS.map((aff) => (
                      <button
                        key={aff}
                        type="button"
                        onClick={() => setCampusAffiliation(aff)}
                        className={cn(
                          "rounded-2xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer",
                          campusAffiliation === aff
                            ? "border-[#C85A32] bg-gradient-to-r from-[#C85A32] to-[#D96B43] text-[#FAF6F0] shadow-sm"
                            : "border-[#C85A32]/25 bg-white/55 text-[#6E4538] hover:border-[#C85A32]/50 hover:text-[#2C150E] dark:border-[#E8A284]/20 dark:bg-white/[0.04] dark:text-[#E2C8BA]"
                        )}
                      >
                        {aff}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="signup-department"
                      className="text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]"
                    >
                      Department / Program
                    </label>
                    <Input
                      id="signup-department"
                      name="department"
                      placeholder="e.g., Computer Science"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="signup-id-last4"
                      className="text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]"
                    >
                      Campus ID (Last 4 Digits Only)
                    </label>
                    <Input
                      id="signup-id-last4"
                      name="campusIdLast4"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="Optional · e.g., 4821"
                      value={campusIdLast4}
                      onChange={(e) => setCampusIdLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    />
                  </div>
                </div>

                {/* Preferred Staffed Pickup Zone */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="signup-preferred-zone"
                    className="text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]"
                  >
                    Preferred Handoff Campus Desk *
                  </label>
                  <select
                    id="signup-preferred-zone"
                    value={preferredZoneId}
                    onChange={(e) => setPreferredZoneId(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-[#C85A32]/30 bg-white/65 px-3.5 text-sm font-medium text-[#2C150E] backdrop-blur-xl transition-colors focus:border-[#C85A32] focus:outline-none dark:border-[#E8A284]/25 dark:bg-[#24110B]/70 dark:text-white"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id} className="bg-[#2C150E] text-[#FAF6F0]">
                        {z.name} — {z.building}
                        {z.isStaffedDesk ? " (Staffed Desk)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Notification Preferences */}
                <div className="space-y-2.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]">
                    <Bell className="h-3.5 w-3.5 text-[#C85A32] dark:text-[#E8A284]" />
                    Recovery Notifications
                  </span>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <label className="liquid-glass-subtle flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 text-xs">
                      <input
                        type="checkbox"
                        checked={notifyMatchAlerts}
                        onChange={(e) => setNotifyMatchAlerts(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#C85A32]"
                      />
                      <div>
                        <p className="font-semibold text-[#2C150E] dark:text-[#FAF6F0]">
                          Strong Match Alerts
                        </p>
                        <p className="text-[11px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                          Notify when Matcher scores &ge; 62%
                        </p>
                      </div>
                    </label>

                    <label className="liquid-glass-subtle flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 text-xs">
                      <input
                        type="checkbox"
                        checked={notifyHandoffUpdates}
                        onChange={(e) => setNotifyHandoffUpdates(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#C85A32]"
                      />
                      <div>
                        <p className="font-semibold text-[#2C150E] dark:text-[#FAF6F0]">
                          Handoff Desk Codes
                        </p>
                        <p className="text-[11px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                          Desk hours &amp; one-time FND pickup alerts
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs font-medium text-rose-800 dark:text-rose-200"
                  >
                    {errorMessage}
                  </div>
                )}

                {successMessage && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs font-medium text-emerald-900 dark:text-emerald-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{successMessage}</span>
                  </div>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                  <UserPlus className="h-4 w-4" />
                  {submitting
                    ? "Saving Signup Details..."
                    : authMethod === "sign_in"
                      ? "Sign In with Email & Password"
                      : actor.isRegisteredSignup
                        ? "Update Signup Details"
                        : isSupabaseConfigured
                          ? authMethod === "magic_link"
                            ? "Send Magic Link & Save Profile"
                            : "Create Campus Account"
                          : "Create Local Demo Account"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Side: Active Profile & Privacy Details */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#C85A32] dark:text-[#E8A284]" />
                  Active Account Summary
                </CardTitle>
                <Badge variant={actor.isDemo ? "amber" : "emerald"}>
                  {actor.isDemo ? "Demo" : "Verified"}
                </Badge>
              </div>
              <CardDescription>
                Live session details attached when reporting lost or found items.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="liquid-glass-subtle space-y-3 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-bold text-[#2C150E] dark:text-[#FAF6F0]">
                      {actor.name}
                    </p>
                    <p className="text-xs text-[#6E4538] dark:text-[#E2C8BA]">
                      {actor.email || "Not signed in"}
                    </p>
                  </div>
                  <Badge variant="neutral" className="capitalize">
                    {actor.role}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2.5 border-t border-[#C85A32]/15 pt-3 text-xs">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E4538]/80 dark:text-[#E2C8BA]/70">
                      Affiliation
                    </span>
                    <p className="mt-0.5 font-semibold text-[#2C150E] dark:text-white">
                      {actor.profile?.campusAffiliation ?? campusAffiliation}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E4538]/80 dark:text-[#E2C8BA]/70">
                      Department
                    </span>
                    <p className="mt-0.5 truncate font-semibold text-[#2C150E] dark:text-white">
                      {(actor.profile?.department || department) || "Campus Wide"}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E4538]/80 dark:text-[#E2C8BA]/70">
                      ID Desk Check
                    </span>
                    <p className="mt-0.5 font-mono font-semibold text-[#2C150E] dark:text-white">
                      {(actor.profile?.campusIdLast4 || campusIdLast4)
                        ? `•••• ${actor.profile?.campusIdLast4 || campusIdLast4}`
                        : "In-person ID"}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E4538]/80 dark:text-[#E2C8BA]/70">
                      Preferred Desk
                    </span>
                    <p className="mt-0.5 truncate font-semibold text-[#2C150E] dark:text-white">
                      {zones.find(
                        (z) => z.id === (actor.profile?.preferredZoneId || preferredZoneId)
                      )?.name ?? preferredZone?.name}
                    </p>
                  </div>
                </div>
              </div>

              {actor.isRegisteredSignup && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={signingOut}
                  onClick={handleSignOut}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {signingOut ? "Signing out..." : "Sign Out of Custom Account"}
                </Button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <Button asChild variant="default" size="sm">
                  <Link href="/report/lost">Report Lost</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/report/found">Report Found</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="h-4 w-4 text-[#C85A32] dark:text-[#E8A284]" />
                Account Privacy &amp; Role Guardrails
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-[#6E4538] dark:text-[#E2C8BA]/85">
              <div className="liquid-glass-subtle flex items-start gap-2.5 rounded-2xl p-3">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
                <p>
                  Public signup strictly provisions a standard{" "}
                  <strong className="text-[#2C150E] dark:text-white">user</strong> role. Staff desk
                  permissions are assigned server-side only.
                </p>
              </div>
              <div className="liquid-glass-subtle flex items-start gap-2.5 rounded-2xl p-3">
                <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
                <p>
                  Email addresses and optional ID last-4 digits are withheld from public lost/found
                  listings until ownership passes verification.
                </p>
              </div>
              <div className="liquid-glass-subtle flex items-start gap-2.5 rounded-2xl p-3">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
                <p className="flex items-center gap-1">
                  <Sparkles className="h-3 w-3 shrink-0 text-[#C85A32]" />
                  Selected pickup desk prioritizes daytime staffed counters for safe recovery.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
