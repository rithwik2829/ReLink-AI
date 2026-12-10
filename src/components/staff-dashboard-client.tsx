"use client";

import {
  ArrowRight,
  CheckCircle2,
  LayoutDashboard,
  MapPin,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { AgentTimeline } from "@/components/agent-timeline";
import { useToast } from "@/components/providers";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AgentEvent, MatchRecord, PublicItem } from "@/lib/types";
import { safePercent } from "@/lib/utils";

interface EnrichedMatch extends MatchRecord {
  lostItem: PublicItem | null;
  foundItem: PublicItem | null;
}

export function StaffDashboardClient({
  actorRole,
  isDemoMode,
  metrics,
  zoneCounts,
  matches,
  recentEvents,
}: {
  actorRole: string;
  isDemoMode: boolean;
  metrics: {
    totalItems: number;
    openItems: number;
    matchedItems: number;
    returnedItems: number;
    matchRatePct: number;
    totalMatches: number;
  };
  zoneCounts: { zoneId: string; name: string; isStaffedDesk: boolean; count: number }[];
  matches: EnrichedMatch[];
  recentEvents: AgentEvent[];
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const isStaff = actorRole === "staff" || actorRole === "admin";
  const maxZoneCount = Math.max(1, ...zoneCounts.map((z) => z.count));

  async function switchToDemoStaff() {
    const res = await fetch("/api/auth/demo-actor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actorId: "demo-staff-jordan" }),
    });
    if (res.ok) {
      pushToast({
        title: "Switched to Demo Staff",
        description: "Desk override actions are now enabled.",
        tone: "success",
      });
      router.refresh();
    }
  }

  async function runStaffAction(
    matchId: string,
    action:
      | "confirm_handoff"
      | "close_case"
      | "force_match_verify"
      | "reject_match"
      | "reset_verification_cooldown"
  ) {
    setBusyId(matchId);
    try {
      const res = await fetch(`/api/staff/cases/${matchId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({
          title: "Staff action blocked",
          description: data.error || "Staff role required.",
          tone: "error",
        });
        return;
      }
      pushToast({
        title: "Staff desk updated case",
        description: `Applied ${action.replaceAll("_", " ")}.`,
        tone: "success",
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Badge variant="indigo">
            <LayoutDashboard className="h-3 w-3" /> Lost &amp; Found Desk Operations
          </Badge>
          <h1 className="text-3xl font-bold tracking-[-0.03em] text-slate-950 sm:text-4xl dark:text-white">
            Staff Desk &amp; Case Triage
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Monitor open campus cases, zone activity, and execute verified desk handovers.
          </p>
        </div>

        {!isStaff && isDemoMode && (
          <Button onClick={switchToDemoStaff} variant="default" size="lg">
            <UserCheck className="h-4 w-4" />
            Switch to Demo Staff Role
          </Button>
        )}
      </div>

      {!isStaff && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-950 dark:text-amber-200"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Read-only view ({actorRole} role)</p>
            <p className="mt-0.5 opacity-90">
              Override buttons require a Staff or Admin session.
              {isDemoMode
                ? " Use the button above or the top Demo switcher to act as Demo Staff."
                : " Sign in with a staff profile in Supabase."}
            </p>
          </div>
        </div>
      )}

      {/* Executive KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Total Reports
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
              {metrics.totalItems}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Open Unresolved
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {metrics.openItems}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Match Rate
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {metrics.matchRatePct}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Returned / Closed
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-sky-600 dark:text-sky-400">
              {metrics.returnedItems}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Case Queue */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Candidate Match Queue ({matches.length})</CardTitle>
              <CardDescription>
                Approve in-person desk verification, confirm handover, or reset lockouts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {matches.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-white/10">
                  No candidate matches in queue.
                </p>
              ) : (
                matches.map((m) => (
                  <div
                    key={m.id}
                    className="liquid-glass-subtle space-y-3.5 rounded-2xl p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-gradient-to-r from-[#C85A32] to-[#D96B43] px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#FAF6F0]">
                          {safePercent(m.totalScore)}% Match
                        </span>
                        <StatusBadge status={m.status} />
                        {m.isDemo && <Badge variant="neutral">Demo</Badge>}
                      </div>
                      <Link
                        href={`/matches/${m.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32] hover:underline dark:text-[#E8A284]"
                      >
                        Inspect Case <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    <div className="grid gap-1.5 text-xs">
                      <p>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                          Lost:
                        </span>{" "}
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {m.lostItem?.title}
                        </span>
                      </p>
                      <p>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Found:
                        </span>{" "}
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {m.foundItem?.title}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {m.status !== "verified" &&
                        m.status !== "handed_over" &&
                        m.status !== "closed" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={!isStaff || busyId === m.id}
                            onClick={() => runStaffAction(m.id, "force_match_verify")}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve In-Person Verify
                          </Button>
                        )}
                      {m.status !== "handed_over" && m.status !== "closed" && (
                        <Button
                          size="sm"
                          variant="accent"
                          disabled={!isStaff || busyId === m.id}
                          onClick={() => runStaffAction(m.id, "confirm_handoff")}
                        >
                          Confirm Handover
                        </Button>
                      )}
                      {m.status !== "closed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!isStaff || busyId === m.id}
                          onClick={() => runStaffAction(m.id, "close_case")}
                        >
                          Close Case
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!isStaff || busyId === m.id}
                        onClick={() => runStaffAction(m.id, "reset_verification_cooldown")}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reset Cooldown
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Campus Zone Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Reports by Campus Zone
              </CardTitle>
              <CardDescription>
                Distribution of logged lost &amp; found items across campus buildings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {zoneCounts.map((z) => (
                <div key={z.zoneId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {z.name}{" "}
                      {z.isStaffedDesk && (
                        <span className="ml-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Staffed Desk
                        </span>
                      )}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-950 dark:text-white">
                      {z.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#C85A32]/15 dark:bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#C85A32] to-[#E89B7C]"
                      style={{ width: `${Math.round((z.count / maxZoneCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent Agent Activity */}
        <div className="space-y-4 lg:col-span-4">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-slate-950 dark:text-white">
            Recent Agent Activity
          </h2>
          <AgentTimeline events={recentEvents} />
        </div>
      </div>
    </div>
  );
}
