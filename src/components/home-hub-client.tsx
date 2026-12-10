"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Handshake,
  Lock,
  MapPin,
  PlusCircle,
  Search,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { AiPipelineCard } from "@/components/ai-pipeline-card";
import { ItemVisualPreview } from "@/components/demo-item-artwork";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { CampusZone, MatchRecord, PublicItem } from "@/lib/types";
import { formatRelativeTime, safePercent } from "@/lib/utils";

interface EnrichedMatch extends MatchRecord {
  lostItem: PublicItem | null;
  foundItem: PublicItem | null;
}

export function HomeHubClient({
  initialItems,
  initialMatches,
  zones,
}: {
  initialItems: PublicItem[];
  initialMatches: EnrichedMatch[];
  zones: CampusZone[];
}) {
  const [filterType, setFilterType] = React.useState<"all" | "lost" | "found">("all");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "open" | "matched" | "recovered">(
    "all"
  );
  const [selectedZoneId, setSelectedZoneId] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [hoveredZone, setHoveredZone] = React.useState<string | null>(null);

  const filteredItems = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (filterType !== "all" && item.type !== filterType) return false;
      if (selectedZoneId && item.zoneId !== selectedZoneId) return false;
      if (statusFilter === "open" && item.status !== "reported") return false;
      if (
        statusFilter === "matched" &&
        !["matched", "verifying", "verified"].includes(item.status)
      ) {
        return false;
      }
      if (statusFilter === "recovered" && !["handed_over", "closed"].includes(item.status)) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.attributes?.brand ?? "").toLowerCase().includes(q)
      );
    });
  }, [initialItems, filterType, statusFilter, selectedZoneId, query]);

  const zoneName = (id: string) => zones.find((z) => z.id === id)?.name ?? id;

  const lostCount = initialItems.filter((i) => i.type === "lost").length;
  const foundCount = initialItems.filter((i) => i.type === "found").length;
  const returnedCount = initialItems.filter(
    (i) => i.status === "handed_over" || i.status === "closed"
  ).length;
  const topMatch = initialMatches[0] ?? null;

  const pipelineSteps = [
    {
      step: "01",
      title: "Report & Seal",
      detail: "Finder-only secret locked server-side",
      icon: Lock,
      href: "/report/found",
    },
    {
      step: "02",
      title: "Explainable Match",
      detail: "4-signal scoring + time guard",
      icon: Sparkles,
      href: "#suggested-matches-heading",
    },
    {
      step: "03",
      title: "Private Check",
      detail: "3-attempt verification challenge",
      icon: ShieldCheck,
      href: topMatch ? `/matches/${topMatch.id}` : "#suggested-matches-heading",
    },
    {
      step: "04",
      title: "Safe Desk Pickup",
      detail: "Daytime staffed desk + RLK code",
      icon: Handshake,
      href: "/staff",
    },
  ];

  const hasActiveFilters =
    filterType !== "all" || statusFilter !== "all" || Boolean(selectedZoneId) || Boolean(query);

  function clearAllFilters() {
    setFilterType("all");
    setStatusFilter("all");
    setSelectedZoneId(null);
    setQuery("");
  }

  function trackCardPointer(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  return (
    <div className="space-y-12">
      {/* Asymmetric Terracotta & Ivory Liquid Glass Bento Hero */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left Liquid Glass Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="min-w-0 lg:col-span-7"
        >
          <div
            onPointerMove={trackCardPointer}
            className="liquid-glass liquid-card-hover group/card relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-7 sm:p-10"
          >
            <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-45" />
            <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#D96B43]/20 blur-3xl transition-transform duration-500 group-hover/card:scale-110" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover/card:opacity-100"
              style={{
                background:
                  "radial-gradient(480px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.58), rgba(200, 90, 50, 0.18) 40%, transparent 72%)",
              }}
            />

            <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C85A32]/30 bg-[#C85A32]/10 px-3.5 py-1 text-xs font-semibold text-[#8F3719] backdrop-blur-md dark:border-[#E8A284]/30 dark:text-[#FAD7C8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C85A32] dark:text-[#E8A284]" />
              Private-First Recovery · Zero Secret Exposure
            </div>

            <h1 className="font-display max-w-xl text-3xl font-bold tracking-[-0.04em] text-[#2C150E] sm:text-5xl sm:leading-[1.05] dark:text-[#FAF6F0]">
              Recover lost items{" "}
              <span className="bg-gradient-to-r from-[#C85A32] via-[#D96B43] to-[#9E3F1C] bg-clip-text text-transparent dark:from-[#FAD7C8] dark:via-[#E8A284] dark:to-[#D96B43]">
                without exposing private details.
              </span>
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-[#6E4538] dark:text-[#E2C8BA]/85">
              ReLink AI pairs lost reports with found submissions using explainable multi-signal
              scoring, verifies ownership privately against sealed finder secrets, and routes pickup
              through staffed campus desks.
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/report/lost">
                  <SearchCheck className="h-4 w-4" />
                  Report Lost Item
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                <Link href="/report/found">
                  <PlusCircle className="h-4 w-4" />
                  Report Found Item
                </Link>
              </Button>
            </div>
          </div>

          <div className="relative z-10 mt-8 grid grid-cols-1 gap-3 border-t border-[#C85A32]/20 pt-6 text-xs text-[#6E4538] sm:grid-cols-3 dark:text-[#E2C8BA]/85">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
              <span>Finder secrets sealed server-side</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
              <span>Transparent 4-signal scoring</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
              <span>Daytime staffed desk handoff</span>
            </div>
          </div>
          </div>
        </motion.div>

        {/* Right Interactive Liquid Campus Radar Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="min-w-0 lg:col-span-5"
        >
          <div
            onPointerMove={trackCardPointer}
            className="liquid-glass liquid-card-hover group/card relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-6 text-[#2C150E] dark:text-[#FAF6F0]"
          >
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-[#C85A32]/20 blur-3xl transition-transform duration-500 group-hover/card:scale-110" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover/card:opacity-100"
              style={{
                background:
                  "radial-gradient(460px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.56), rgba(200, 90, 50, 0.18) 40%, transparent 72%)",
              }}
            />

            <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#C85A32] shadow-[0_0_10px_#C85A32]" />
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#6E4538] dark:text-[#E2C8BA]">
                  Interactive Campus Radar
                </span>
              </div>
              <Link
                href="/status"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E4538] transition-colors hover:text-[#C85A32] dark:text-[#E2C8BA] dark:hover:text-white"
              >
                Diagnostics <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Interactive Zone-Filtering Espresso-Terracotta Map */}
            <div className="relative overflow-hidden rounded-2xl border border-[#C85A32]/25 bg-[#24110B]/92 p-3 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
              <svg
                viewBox="0 0 100 54"
                role="img"
                aria-label="Interactive campus recovery radar — click a zone node to filter reports"
                className="h-36 w-full"
              >
                <path
                  d="M 8 34 Q 46 25 90 31 M 44 6 L 44 48 M 20 12 L 80 46"
                  stroke="rgba(232,162,132,0.25)"
                  strokeWidth="0.7"
                  fill="none"
                  strokeDasharray="1.5 1.5"
                />
                {zones.map((z) => {
                  const isHovered = hoveredZone === z.id;
                  const isSelected = selectedZoneId === z.id;
                  return (
                    <g
                      key={z.id}
                      onMouseEnter={() => setHoveredZone(z.id)}
                      onMouseLeave={() => setHoveredZone(null)}
                      onClick={() =>
                        setSelectedZoneId((prev) => (prev === z.id ? null : z.id))
                      }
                      className="cursor-pointer"
                    >
                      <circle
                        cx={z.mapX}
                        cy={(z.mapY / 100) * 54}
                        r={isSelected || isHovered ? 4.2 : z.isStaffedDesk ? 2.5 : 1.7}
                        fill={
                          isSelected || isHovered
                            ? "rgba(217,107,67,0.55)"
                            : z.isStaffedDesk
                              ? "rgba(232,162,132,0.3)"
                              : "rgba(250,246,240,0.18)"
                        }
                        stroke={
                          isSelected || isHovered
                            ? "#FAF6F0"
                            : z.isStaffedDesk
                              ? "#D96B43"
                              : "#E8A284"
                        }
                        strokeWidth={isSelected || isHovered ? "0.75" : "0.45"}
                        className="transition-all duration-200"
                      />
                    </g>
                  );
                })}
                {initialItems.slice(0, 8).map((item) => (
                  <circle
                    key={item.id}
                    cx={item.pinX}
                    cy={(item.pinY / 100) * 54}
                    r="1.4"
                    fill={item.type === "lost" ? "#F4A28C" : "#FAF6F0"}
                    className="pointer-events-none"
                  />
                ))}
              </svg>
              <div className="mt-1 flex items-center justify-between px-1 text-[10px] text-[#E2C8BA]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F4A28C]" /> Lost
                </span>
                <span className="truncate px-2 font-medium text-[#FAF6F0]">
                  {hoveredZone
                    ? `${zoneName(hoveredZone)} (click to filter)`
                    : selectedZoneId
                      ? `Filtered: ${zoneName(selectedZoneId)}`
                      : "Click a zone pin to filter"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D96B43]" /> Desk
                </span>
              </div>
            </div>

            {/* 4 Translucent Glass Metric Tiles */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
              <div className="liquid-glass-subtle rounded-2xl px-3.5 py-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C85A32]/45">
                <p className="text-[11px] text-[#6E4538] dark:text-[#E2C8BA]">
                  Lost Reports
                </p>
                <p className="font-display mt-0.5 text-xl font-bold tabular-nums text-[#2C150E] dark:text-[#FAF6F0]">
                  {lostCount}
                </p>
              </div>
              <div className="liquid-glass-subtle rounded-2xl px-3.5 py-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C85A32]/45">
                <p className="text-[11px] text-[#6E4538] dark:text-[#E2C8BA]">
                  Found Reports
                </p>
                <p className="font-display mt-0.5 text-xl font-bold tabular-nums text-[#2C150E] dark:text-[#FAF6F0]">
                  {foundCount}
                </p>
              </div>
              <div className="liquid-glass-subtle rounded-2xl px-3.5 py-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C85A32]/45">
                <p className="text-[11px] text-[#6E4538] dark:text-[#E2C8BA]">
                  Active Matches
                </p>
                <p className="font-display mt-0.5 text-xl font-bold tabular-nums text-[#C85A32] dark:text-[#E8A284]">
                  {initialMatches.length}
                </p>
              </div>
              <div className="liquid-glass-subtle rounded-2xl px-3.5 py-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C85A32]/45">
                <p className="text-[11px] text-[#6E4538] dark:text-[#E2C8BA]">
                  Recovered
                </p>
                <p className="font-display mt-0.5 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {returnedCount}
                </p>
              </div>
            </div>
          </div>

          {topMatch && (
            <Link
              href={`/matches/${topMatch.id}`}
              data-magnetic="true"
              className="relative z-10 mt-4 flex items-center justify-between gap-3 rounded-2xl border border-white/40 bg-gradient-to-r from-[#C85A32] to-[#D96B43] p-3.5 text-[#FAF6F0] shadow-[0_10px_24px_-6px_rgba(200,90,50,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] transition-all hover:brightness-110"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#FAF6F0]/85">
                  Top Candidate Match · {safePercent(topMatch.totalScore)}%
                </p>
                <p className="truncate text-xs font-semibold text-[#FAF6F0]">
                  {topMatch.lostItem?.title}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#FAF6F0]" />
            </Link>
          )}
          </div>
        </motion.div>
      </section>

      {/* 4-Stage Recovery Pipeline Strip */}
      <section aria-label="Recovery workflow steps" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {pipelineSteps.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.step}
              href={item.href}
              className="liquid-glass-subtle group flex items-center gap-3.5 rounded-2xl p-4 transition-all duration-200 hover:-translate-y-1.5 hover:border-[#C85A32]/50 hover:shadow-[0_16px_34px_-10px_rgba(200,90,50,0.28)]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C85A32] to-[#A6421E] text-[#FAF6F0] shadow-sm transition-transform duration-200 group-hover:scale-105">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold text-[#C85A32] dark:text-[#E8A284]">
                    {item.step}
                  </span>
                  <span className="font-display text-sm font-semibold text-[#2C150E] dark:text-[#FAF6F0]">
                    {item.title}
                  </span>
                </div>
                <p className="truncate text-[11px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                  {item.detail}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Suggested Matches + Multi-Agent AI Engine */}
      <section aria-labelledby="suggested-matches-heading" className="space-y-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#C85A32] dark:text-[#E8A284]">
              Matcher Agent
            </p>
            <h2
              id="suggested-matches-heading"
              className="font-display mt-1 text-2xl font-bold tracking-[-0.03em] text-[#2C150E] dark:text-[#FAF6F0]"
            >
              Suggested Matches
            </h2>
            <p className="text-sm text-[#6E4538] dark:text-[#E2C8BA]/80">
              Inspect transparent score breakdowns and complete private verification before any
              handoff code is released.
            </p>
          </div>
        </div>

        {initialMatches.length === 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <CardContent className="flex h-full items-center justify-center py-12 text-center text-sm text-[#6E4538] dark:text-[#E2C8BA]">
                No candidate matches yet. Submit a matching Lost &amp; Found pair to see the
                Matcher Agent score them automatically.
              </CardContent>
            </Card>
            <AiPipelineCard />
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {initialMatches.map((m, idx) => {
              const pct = safePercent(m.totalScore);
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  <Card className="group h-full">
                    <CardContent className="flex h-full flex-col justify-between gap-5 p-6">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#C85A32] to-[#D96B43] px-3 py-1 font-mono text-xs font-bold tabular-nums text-[#FAF6F0] shadow-sm">
                              {pct}% Match
                            </span>
                            <StatusBadge status={m.status} />
                            {m.isDemo && <Badge variant="neutral">Demo</Badge>}
                          </div>
                          <span className="text-xs text-[#6E4538]/75 dark:text-[#E2C8BA]/65">
                            {formatRelativeTime(m.createdAt)}
                          </span>
                        </div>

                        <div className="grid gap-2.5 rounded-2xl border border-[#C85A32]/20 bg-white/55 p-4 text-xs backdrop-blur-md dark:border-[#E8A284]/15 dark:bg-white/[0.04]">
                          <div>
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                              Lost Report
                            </span>
                            <p className="mt-0.5 text-sm font-semibold text-[#2C150E] dark:text-white">
                              {m.lostItem?.title}
                            </p>
                          </div>
                          <div className="border-t border-[#C85A32]/15 pt-2.5 dark:border-[#E8A284]/15">
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#C85A32] dark:text-[#E8A284]">
                              Found Report
                            </span>
                            <p className="mt-0.5 text-sm font-semibold text-[#2C150E] dark:text-white">
                              {m.foundItem?.title}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="liquid-glass-subtle rounded-xl px-2.5 py-1.5 text-center">
                            <p className="text-[10px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                              Traits
                            </p>
                            <p className="font-mono text-xs font-bold text-[#2C150E] dark:text-white">
                              {safePercent(m.scoreBreakdown.textScore)}%
                            </p>
                          </div>
                          <div className="liquid-glass-subtle rounded-xl px-2.5 py-1.5 text-center">
                            <p className="text-[10px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                              Category
                            </p>
                            <p className="font-mono text-xs font-bold text-[#2C150E] dark:text-white">
                              {safePercent(m.scoreBreakdown.categoryScore)}%
                            </p>
                          </div>
                          <div className="liquid-glass-subtle rounded-xl px-2.5 py-1.5 text-center">
                            <p className="text-[10px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                              Distance
                            </p>
                            <p className="font-mono text-xs font-bold text-[#2C150E] dark:text-white">
                              ~{m.scoreBreakdown.distanceMetersEstimate}m
                            </p>
                          </div>
                          <div className="liquid-glass-subtle rounded-xl px-2.5 py-1.5 text-center">
                            <p className="text-[10px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                              Timing
                            </p>
                            <p className="font-mono text-xs font-bold text-[#2C150E] dark:text-white">
                              +{m.scoreBreakdown.timeDeltaHours.toFixed(1)}h
                            </p>
                          </div>
                        </div>
                      </div>

                      <Button asChild variant="default" className="w-full">
                        <Link href={`/matches/${m.id}`}>
                          Inspect Breakdown &amp; Verify
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
            {initialMatches.length % 2 === 1 && <AiPipelineCard />}
          </div>
        )}
      </section>

      {/* Recent Reports */}
      <section aria-labelledby="recent-reports-heading" className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#C85A32] dark:text-[#E8A284]">
              Campus Inventory
            </p>
            <h2
              id="recent-reports-heading"
              className="font-display mt-1 text-2xl font-bold tracking-[-0.03em] text-[#2C150E] dark:text-[#FAF6F0]"
            >
              Recent Reports
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-60">
              <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-[#8F3719]/60 dark:text-[#E8A284]" />
              <Input
                aria-label="Search reports"
                placeholder="Search title, brand, zone..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="inline-flex rounded-2xl border border-[#C85A32]/25 bg-white/60 p-1 backdrop-blur-xl dark:border-[#E8A284]/20 dark:bg-[#24110B]/60">
              {(["all", "lost", "found"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterType(tab)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition-all cursor-pointer ${
                    filterType === tab
                      ? "bg-gradient-to-r from-[#C85A32] to-[#D96B43] text-[#FAF6F0] shadow-sm"
                      : "text-[#6E4538] hover:text-[#2C150E] dark:text-[#E2C8BA] dark:hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Status & Zone Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: "All Statuses" },
              { id: "open", label: "Open" },
              { id: "matched", label: "Matched / Verifying" },
              { id: "recovered", label: "Recovered" },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatusFilter(s.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer ${
                statusFilter === s.id
                  ? "border-[#C85A32]/60 bg-[#C85A32]/20 text-[#2C150E] dark:text-white"
                  : "border-[#C85A32]/20 bg-white/45 text-[#6E4538] hover:bg-[#C85A32]/10 dark:border-[#E8A284]/15 dark:bg-white/[0.04] dark:text-[#E2C8BA]"
              }`}
            >
              {s.label}
            </button>
          ))}

          {selectedZoneId && (
            <button
              type="button"
              onClick={() => setSelectedZoneId(null)}
              className="inline-flex items-center gap-1 rounded-full border border-[#C85A32]/50 bg-[#C85A32]/20 px-3 py-1 text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0] cursor-pointer"
            >
              <MapPin className="h-3 w-3" />
              Zone: {zoneName(selectedZoneId)}
              <X className="h-3 w-3" />
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-medium text-[#C85A32] underline-offset-2 hover:underline dark:text-[#E8A284] cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {filteredItems.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center text-sm text-[#6E4538] dark:text-[#E2C8BA]">
              <p>No reports match your active filters.</p>
              {hasActiveFilters && (
                <Button type="button" variant="outline" size="sm" onClick={clearAllFilters}>
                  Clear all filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {filteredItems.map((item) => (
              <Card
                key={item.id}
                className="group flex flex-col justify-between"
              >
                <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant={item.type === "lost" ? "rose" : "default"}>
                          {item.type === "lost" ? "Lost" : "Found"}
                        </Badge>
                        <StatusBadge status={item.status} />
                      </div>
                      {item.isDemo && <Badge variant="neutral">Demo</Badge>}
                    </div>

                    <div className="overflow-hidden rounded-2xl transition-transform duration-300 ease-out group-hover:scale-[1.02]">
                      <ItemVisualPreview item={item} />
                    </div>

                    <div>
                      <h3 className="font-display line-clamp-2 text-base font-semibold tracking-[-0.015em] text-[#2C150E] dark:text-[#FAF6F0]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6E4538] dark:text-[#E2C8BA]/80">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-[#C85A32]/15 pt-3.5 dark:border-[#E8A284]/15">
                    <div className="flex items-center justify-between text-[11px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
                        <span className="truncate">{zoneName(item.zoneId)}</span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatRelativeTime(item.occurredAt)}
                      </span>
                    </div>

                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link href={`/items/${item.id}`}>
                        Open Case &amp; Agent Timeline
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
