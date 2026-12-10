import { ArrowLeft, ArrowRight, Lock, MapPin, ShieldAlert, Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AgentTimeline } from "@/components/agent-timeline";
import { CategoryIcon, getCategoryLabel } from "@/components/category-icon";
import { ItemVisualPreview } from "@/components/demo-item-artwork";
import { LifecycleStepper } from "@/components/lifecycle-stepper";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getRepository } from "@/lib/storage";
import { formatDateTime, safePercent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ItemCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const repo = getRepository();

  const item = await repo.getItemById(id);
  if (!item) {
    notFound();
  }

  const [matches, events, zones, allItems] = await Promise.all([
    repo.listMatchesForItem(item.id),
    repo.listAgentEventsForItem(item.id),
    repo.getCampusZones(),
    repo.listItems(),
  ]);

  const zone = zones.find((z) => z.id === item.zoneId);
  const hasSecretOnServer =
    item.type === "found" ? Boolean(await repo.getItemSecret(item.id)) : false;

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

      {/* Case Header & Lifecycle */}
      <Card>
        <CardHeader className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <CategoryIcon category={item.category} size="lg" />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={item.type === "lost" ? "rose" : "default"}>
                    {item.type === "lost" ? "Lost Report" : "Found Report"}
                  </Badge>
                  <StatusBadge status={item.status} />
                  {item.isDemo && <Badge variant="neutral">Demo</Badge>}
                  {item.containsIdRedaction && (
                    <Badge variant="indigo">
                      <ShieldAlert className="h-3 w-3" /> ID Privacy Shielded
                    </Badge>
                  )}
                </div>
                <h1 className="text-2xl font-bold tracking-[-0.025em] text-slate-950 sm:text-3xl dark:text-white">
                  {item.title}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Reported by {item.reporterName} · Occurred {formatDateTime(item.occurredAt)}
                </p>
              </div>
            </div>
          </div>

          <LifecycleStepper status={item.status} />
        </CardHeader>
      </Card>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Item Record</CardTitle>
              <CardDescription>Public-safe metadata indexed for matching.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ItemVisualPreview item={item} />

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {item.description}
              </p>

              <div className="grid gap-3 rounded-2xl border border-slate-900/[0.06] bg-slate-50/70 p-4 text-xs sm:grid-cols-2 dark:border-white/[0.07] dark:bg-white/[0.02]">
                <div>
                  <span className="text-slate-500">Category:</span>{" "}
                  <strong className="text-slate-950 dark:text-white">
                    {getCategoryLabel(item.category)}
                  </strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-slate-500">Zone:</span>{" "}
                  <strong className="text-slate-950 dark:text-white">
                    {zone?.name ?? item.zoneId} ({item.pinX}%, {item.pinY}%)
                  </strong>
                </div>
                {item.attributes?.color && (
                  <div>
                    <span className="text-slate-500">Color:</span>{" "}
                    <strong className="text-slate-950 dark:text-white">
                      {item.attributes.color}
                    </strong>
                  </div>
                )}
                {item.attributes?.brand && (
                  <div>
                    <span className="text-slate-500">Brand:</span>{" "}
                    <strong className="text-slate-950 dark:text-white">
                      {item.attributes.brand}
                    </strong>
                  </div>
                )}
                {item.attributes?.material && (
                  <div>
                    <span className="text-slate-500">Material:</span>{" "}
                    <strong className="text-slate-950 dark:text-white">
                      {item.attributes.material}
                    </strong>
                  </div>
                )}
                {item.attributes?.distinguishingMarks && (
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">Distinguishing Marks:</span>{" "}
                    <strong className="text-slate-950 dark:text-white">
                      {item.attributes.distinguishingMarks}
                    </strong>
                  </div>
                )}
              </div>

              {item.type === "found" && hasSecretOnServer && (
                <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs text-emerald-950 dark:text-emerald-200">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <div>
                    <p className="font-semibold">Finder-Only Verification Detail Sealed</p>
                    <p className="mt-0.5 opacity-90">
                      Private ownership details are stored strictly server-side and are never
                      sent to the browser.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Candidate Matches ({matches.length})
              </CardTitle>
              <CardDescription>
                Review transparent match scores and start private ownership verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {matches.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-white/10">
                  No plausible candidate matches yet. New submissions automatically trigger the
                  Matcher Agent.
                </p>
              ) : (
                matches.map((m) => {
                  const counterpartId =
                    m.lostItemId === item.id ? m.foundItemId : m.lostItemId;
                  const counterpart = allItems.find((i) => i.id === counterpartId);
                  const pct = safePercent(m.totalScore);
                  return (
                    <div
                      key={m.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-900/[0.07] bg-slate-50/50 p-4 sm:flex-row sm:items-center dark:border-white/[0.08] dark:bg-white/[0.02]"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-950 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-white dark:bg-white dark:text-slate-950">
                            {pct}% Score
                          </span>
                          <StatusBadge status={m.status} />
                        </div>
                        <p className="text-sm font-semibold text-slate-950 dark:text-white">
                          {counterpart?.title ?? "Matched Report"}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {m.explanation}
                        </p>
                      </div>
                      <Button asChild size="sm" className="shrink-0">
                        <Link href={`/matches/${m.id}`}>
                          Open Match
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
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
