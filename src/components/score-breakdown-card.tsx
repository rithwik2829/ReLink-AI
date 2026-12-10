import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ScoreBreakdown } from "@/lib/types";
import { safePercent } from "@/lib/utils";

export function ScoreBreakdownCard({
  totalScore,
  breakdown,
}: {
  totalScore: number;
  breakdown: ScoreBreakdown;
}) {
  const pct = safePercent(totalScore);

  const signals = [
    ...(breakdown.embeddingScore !== null && breakdown.embeddingScore !== undefined
      ? [
          {
            label: "Gemini Multimodal Embedding",
            score: breakdown.embeddingScore,
            weight: breakdown.weights.embedding ?? 0.35,
            bar: "bg-gradient-to-r from-[#8F3719] to-[#C85A32]",
          },
        ]
      : []),
    {
      label: "Description & Attribute Similarity",
      score: breakdown.textScore,
      weight: breakdown.weights.text,
      bar: "bg-gradient-to-r from-[#C85A32] to-[#E07A54]",
    },
    {
      label: "Category Alignment",
      score: breakdown.categoryScore,
      weight: breakdown.weights.category,
      bar: "bg-gradient-to-r from-[#D96B43] to-[#F0A682]",
    },
    {
      label: `Location Proximity (~${breakdown.distanceMetersEstimate}m)`,
      score: breakdown.locationScore,
      weight: breakdown.weights.location,
      bar: "bg-gradient-to-r from-[#B84B25] to-[#D96B43]",
    },
    {
      label: `Time Plausibility (+${breakdown.timeDeltaHours.toFixed(1)}h after loss)`,
      score: breakdown.timeScore,
      weight: breakdown.weights.time,
      bar: "bg-gradient-to-r from-[#C85A32] to-[#E89B7C]",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Transparent Match Breakdown</CardTitle>
            <CardDescription>
              Explainable hybrid scoring across description, category, proximity, and time.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#C85A32] to-[#D96B43] px-4 py-2 text-[#FAF6F0] shadow-md">
            <span className="font-mono text-lg font-bold tabular-nums">{pct}%</span>
            <span className="text-[11px] font-semibold opacity-90">Confidence</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-3.5">
          {signals.map((sig) => {
            const sigPct = safePercent(sig.score);
            return (
              <div key={sig.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#2C150E] dark:text-[#FAF6F0]">
                    {sig.label}{" "}
                    <span className="font-mono text-[10px] text-[#6E4538] dark:text-[#E2C8BA]/70">
                      ({Math.round(sig.weight * 100)}% wt)
                    </span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#2C150E] dark:text-white">
                    {sigPct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#C85A32]/15 dark:bg-white/[0.08]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${sig.bar}`}
                    style={{ width: `${sigPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <ul className="grid gap-2 rounded-2xl border border-[#C85A32]/20 bg-white/50 p-4 text-xs text-[#6E4538] backdrop-blur-md sm:grid-cols-2 dark:border-[#E8A284]/15 dark:bg-white/[0.03] dark:text-[#E2C8BA]">
          {breakdown.reasons.map((r) => (
            <li key={r} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C85A32]" />
              <span className="leading-relaxed">{r}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
