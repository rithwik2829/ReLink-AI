"use client";

import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Handshake,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useToast } from "@/components/providers";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  CampusZone,
  HandoffRecord,
  MatchRecord,
  VerificationChallengePublic,
} from "@/lib/types";
import { safePercent } from "@/lib/utils";

export function MatchWorkflowClient({
  match,
  initialChallenge,
  initialHandoff,
  zones,
}: {
  match: MatchRecord;
  initialChallenge: VerificationChallengePublic | null;
  initialHandoff: HandoffRecord | null;
  zones: CampusZone[];
}) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [challenge, setChallenge] = React.useState<VerificationChallengePublic | null>(
    initialChallenge
  );
  const [handoff, setHandoff] = React.useState<HandoffRecord | null>(initialHandoff);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [loadingChallenge, setLoadingChallenge] = React.useState(false);
  const [submittingAnswers, setSubmittingAnswers] = React.useState(false);
  const [handoffBusy, setHandoffBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const staffedZones = zones.filter((z) => z.isStaffedDesk);
  const [deskZoneId, setDeskZoneId] = React.useState(
    initialHandoff?.deskZoneId ?? staffedZones[0]?.id ?? "zone-sci-library"
  );
  const [proposedWindow, setProposedWindow] = React.useState(
    initialHandoff?.proposedWindow ?? "Tomorrow · 10:00–16:00 (Daytime Staffed Desk Hours)"
  );

  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  React.useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  async function handleStartVerification() {
    setLoadingChallenge(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/matches/${match.id}/verify`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load verification questions.");
        return;
      }
      setChallenge(data.challenge);
      router.refresh();
    } catch {
      setErrorMsg("Network error loading verification challenge.");
    } finally {
      setLoadingChallenge(false);
    }
  }

  async function handleSubmitVerification(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    setSubmittingAnswers(true);
    setErrorMsg(null);

    try {
      const payload = {
        answers: challenge.questions.map((q) => ({
          questionId: q.id,
          answer: answers[q.id] ?? "",
        })),
      };

      const res = await fetch(`/api/matches/${match.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.challenge) setChallenge(data.challenge);
      if (data.handoff) setHandoff(data.handoff);

      if (res.status === 429 || data.locked) {
        setErrorMsg(
          data.challenge?.lastFeedback ||
            "Attempt limit reached. Cooldown is active before retrying."
        );
        pushToast({
          title: "Verification cooldown active",
          description: "Server-side attempt limit reached.",
          tone: "error",
        });
        router.refresh();
        return;
      }

      if (!res.ok) {
        setErrorMsg(data.error || "Could not evaluate answers.");
        return;
      }

      if (data.passed) {
        pushToast({
          title: "Ownership verified!",
          description: "Safe staffed-desk handoff instructions are now unlocked.",
          tone: "success",
        });
      } else {
        pushToast({
          title: "Verification not passed yet",
          description: data.challenge?.lastFeedback || "Review details and try again.",
          tone: "info",
        });
      }

      router.refresh();
    } catch {
      setErrorMsg("Network error submitting verification answers.");
    } finally {
      setSubmittingAnswers(false);
    }
  }

  async function handleHandoffAction(
    action: "schedule" | "mark_handed_over" | "close_case"
  ) {
    setHandoffBusy(true);
    setErrorMsg(null);
    try {
      const body =
        action === "schedule"
          ? { action, deskZoneId, proposedWindow }
          : { action };

      const res = await fetch(`/api/matches/${match.id}/handoff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Handoff update failed.");
        return;
      }
      setHandoff(data.handoff);
      pushToast({
        title:
          action === "schedule"
            ? "Pickup scheduled"
            : action === "mark_handed_over"
              ? "Handover recorded"
              : "Case closed",
        description: `Handoff status is now ${data.handoff.status.replace("_", " ")}.`,
        tone: "success",
      });
      router.refresh();
    } catch {
      setErrorMsg("Network error updating handoff.");
    } finally {
      setHandoffBusy(false);
    }
  }

  const isLocked =
    challenge?.status === "locked" &&
    challenge.cooldownUntil &&
    nowMs < Date.parse(challenge.cooldownUntil);

  const isVerified = challenge?.status === "passed" || Boolean(handoff);

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4 text-sm text-rose-900 dark:text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1: Private Ownership Verification Vault */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#C85A32] to-[#A6421E] text-[#FAF6F0] shadow-sm">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Private Ownership Verification</CardTitle>
              </div>
            </div>
            {challenge && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1" aria-hidden="true">
                  {Array.from({ length: challenge.maxAttempts }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-2 w-2 rounded-full ${
                        i < challenge.attemptsUsed
                          ? challenge.status === "passed"
                            ? "bg-emerald-500"
                            : "bg-rose-500"
                          : "bg-slate-200 dark:bg-white/15"
                      }`}
                    />
                  ))}
                </div>
                <Badge
                  variant={
                    challenge.status === "passed"
                      ? "emerald"
                      : challenge.status === "locked"
                        ? "rose"
                        : "indigo"
                  }
                >
                  Attempts: {challenge.attemptsUsed} / {challenge.maxAttempts}
                </Badge>
              </div>
            )}
          </div>
          <CardDescription>
            Questions are derived server-side from the finder&apos;s sealed detail without ever
            exposing the answer to the browser.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!challenge ? (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-900/[0.07] bg-slate-50/70 p-5 sm:flex-row sm:items-center dark:border-white/[0.08] dark:bg-white/[0.02]">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-950 dark:text-white">
                  Ready to verify ownership?
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Up to 3 server-checked attempts. Pickup codes stay locked until verification
                  passes.
                </p>
              </div>
              <Button onClick={handleStartVerification} disabled={loadingChallenge}>
                {loadingChallenge ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Start Verification Challenge
              </Button>
            </div>
          ) : isVerified ? (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-950 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="font-semibold">
                  Ownership Verified ({safePercent(challenge.lastScore ?? 1)}% confidence)
                </p>
                <p className="mt-0.5 text-xs opacity-90">{challenge.lastFeedback}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitVerification} className="space-y-4">
              {challenge.lastFeedback && (
                <div
                  role="status"
                  className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-200"
                >
                  <strong>
                    Last Check ({safePercent(challenge.lastScore ?? 0)}% confidence):
                  </strong>{" "}
                  {challenge.lastFeedback}
                </div>
              )}

              {isLocked && challenge.cooldownUntil && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5 text-xs text-rose-900 dark:text-rose-200">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>
                    Cooldown active until{" "}
                    <strong>{new Date(challenge.cooldownUntil).toLocaleTimeString()}</strong>.
                  </span>
                </div>
              )}

              {challenge.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="space-y-2 rounded-2xl border border-slate-900/[0.06] bg-slate-50/50 p-4 dark:border-white/[0.07] dark:bg-white/[0.02]"
                >
                  <label
                    htmlFor={`verify-q-${q.id}`}
                    className="block text-sm font-semibold text-slate-950 dark:text-white"
                  >
                    {idx + 1}. {q.prompt}
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{q.hint}</p>
                  <Textarea
                    id={`verify-q-${q.id}`}
                    required
                    disabled={Boolean(isLocked)}
                    placeholder="Enter your answer..."
                    value={answers[q.id] ?? ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                  />
                </div>
              ))}

              <Button type="submit" disabled={submittingAnswers || Boolean(isLocked)}>
                {submittingAnswers ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submittingAnswers ? "Checking Answers Server-Side..." : "Submit Verification"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Safe Handoff Boarding-Pass Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#C85A32] to-[#D96B43] text-[#FAF6F0] shadow-sm">
                <Handshake className="h-4 w-4" />
              </div>
              <CardTitle>Safe Desk Handoff</CardTitle>
            </div>
            {handoff ? (
              <StatusBadge status={handoff.status} />
            ) : (
              <Badge variant="neutral">
                <Lock className="h-3 w-3" /> Locked Until Verified
              </Badge>
            )}
          </div>
          <CardDescription>
            Handoffs are routed exclusively to staffed public campus desks during daytime hours
            with photo ID checks.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {!handoff ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500 dark:border-white/10">
              Complete ownership verification above to unlock the staffed pickup desk, one-time
              handoff code, and party coordination messages.
            </div>
          ) : (
            <div className="space-y-5">
              {/* Ticket-style Terracotta & Ivory Pickup Pass */}
              <div className="overflow-hidden rounded-2xl border border-[#C85A32]/35 bg-[#2C150E]/92 text-[#FAF6F0] shadow-lg backdrop-blur-xl">
                <div className="grid gap-4 p-5 sm:grid-cols-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[#E8A284]">
                      One-Time Pickup Code
                    </p>
                    <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-[#F4B99E]">
                      {handoff.pickupCode}
                    </p>
                  </div>
                  <div className="sm:border-l sm:border-dashed sm:border-[#E8A284]/30 sm:pl-5">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[#E8A284]">
                      Assigned Staffed Desk
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#FAF6F0]">
                      <Building2 className="h-4 w-4 text-[#D96B43]" />
                      {handoff.deskName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#E2C8BA]">{handoff.proposedWindow}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-900/[0.07] bg-slate-50/60 p-4 text-xs dark:border-white/[0.08] dark:bg-white/[0.02]">
                  <p className="font-semibold text-slate-950 dark:text-white">Owner Guidance</p>
                  <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-400">
                    {handoff.ownerMessage}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-900/[0.07] bg-slate-50/60 p-4 text-xs dark:border-white/[0.08] dark:bg-white/[0.02]">
                  <p className="font-semibold text-slate-950 dark:text-white">
                    Finder / Desk Guidance
                  </p>
                  <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-400">
                    {handoff.finderMessage}
                  </p>
                </div>
              </div>

              <ul className="space-y-1.5 rounded-2xl border border-slate-900/[0.06] bg-slate-50/70 p-4 text-xs text-slate-600 dark:border-white/[0.07] dark:bg-white/[0.02] dark:text-slate-300">
                {handoff.guidance.map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>

              {handoff.status !== "closed" && (
                <div className="space-y-3 border-t border-slate-900/[0.07] pt-4 dark:border-white/[0.08]">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="handoff-desk"
                        className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Staffed Pickup Desk
                      </label>
                      <select
                        id="handoff-desk"
                        value={deskZoneId}
                        onChange={(e) => setDeskZoneId(e.target.value)}
                        className="h-10 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm text-slate-950 dark:border-white/10 dark:bg-[#0B0E14] dark:text-white"
                      >
                        {staffedZones.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name} ({z.deskHours})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="handoff-window"
                        className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Daytime Pickup Window
                      </label>
                      <Input
                        id="handoff-window"
                        value={proposedWindow}
                        onChange={(e) => setProposedWindow(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={handoffBusy}
                      onClick={() => handleHandoffAction("schedule")}
                    >
                      Schedule Pickup Slot
                    </Button>
                    {handoff.status !== "handed_over" && (
                      <Button
                        type="button"
                        variant="accent"
                        disabled={handoffBusy}
                        onClick={() => handleHandoffAction("mark_handed_over")}
                      >
                        Mark Handed Over
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={handoffBusy}
                      onClick={() => handleHandoffAction("close_case")}
                    >
                      Close Case
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
