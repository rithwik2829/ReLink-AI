import { ArrowLeft, Lock, MapPin } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AgentTimeline } from "@/components/agent-timeline";
import { CategoryIcon } from "@/components/category-icon";
import { ItemVisualPreview } from "@/components/demo-item-artwork";
import { LifecycleStepper } from "@/components/lifecycle-stepper";
import { MatchWorkflowClient } from "@/components/match-workflow-client";
import { ScoreBreakdownCard } from "@/components/score-breakdown-card";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRepository } from "@/lib/storage";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const repo = getRepository();

  const match = await repo.getMatchById(id);
  if (!match) {
    notFound();
  }

  const [lostItem, foundItem, challenge, handoff, zones, lostEvents, foundEvents] =
    await Promise.all([
      repo.getItemById(match.lostItemId),
      repo.getItemById(match.foundItemId),
      repo.getChallengeByMatchId(match.id),
      repo.getHandoffByMatchId(match.id),
      repo.getCampusZones(),
      repo.listAgentEventsForItem(match.lostItemId),
      repo.listAgentEventsForItem(match.foundItemId),
    ]);

  if (!lostItem || !foundItem) {
    notFound();
  }

  const seen = new Set<string>();
  const events = [...lostEvents, ...foundEvents]
    .filter((e) => {
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    })
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

  const zoneName = (zoneId: string) => zones.find((z) => z.id === zoneId)?.name ?? zoneId;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Recovery Hub
        </Link>
      </div>

      <Card>
        <CardHeader className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={lostItem.status} />
                {match.isDemo && <Badge variant="neutral">Demo</Badge>}
              </div>
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-slate-950 sm:text-3xl dark:text-white">
                Match Review &amp; Ownership Recovery
              </h1>
            </div>
          </div>
          <LifecycleStepper status={lostItem.status} />
        </CardHeader>
      </Card>

      {/* Side-by-side Lost vs Found comparison */}
      <div className="grid gap-5 md:grid-cols-2">
        {[
          { label: "Lost Report", item: lostItem, tone: "rose" as const },
          { label: "Found Report", item: foundItem, tone: "default" as const },
        ].map(({ label, item, tone }) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant={tone}>{label}</Badge>
                <Link
                  href={`/items/${item.id}`}
                  className="font-mono text-xs font-medium text-slate-500 hover:text-slate-950 hover:underline dark:text-slate-400 dark:hover:text-white"
                >
                  Case #{item.id.slice(-4)}
                </Link>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <CategoryIcon category={item.category} size="sm" />
                <CardTitle>{item.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <ItemVisualPreview item={item} />
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {item.description}
              </p>
              <div className="flex flex-wrap gap-3 text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {zoneName(item.zoneId)}
                </span>
                <span>· {formatDateTime(item.occurredAt)}</span>
              </div>
              {item.type === "found" && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2.5 text-[11px] font-medium text-emerald-900 dark:text-emerald-200">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  Finder&apos;s private detail is sealed server-side for verification.
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <ScoreBreakdownCard
            totalScore={match.totalScore}
            breakdown={match.scoreBreakdown}
          />
          <MatchWorkflowClient
            match={match}
            initialChallenge={challenge}
            initialHandoff={handoff}
            zones={zones}
          />
        </div>

        <div className="space-y-4 lg:col-span-4">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-slate-950 dark:text-white">
            Agent Activity Timeline
          </h2>
          <AgentTimeline events={events} />
        </div>
      </div>
    </div>
  );
}
