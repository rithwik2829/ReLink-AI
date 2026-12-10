import { Badge } from "@/components/ui/badge";
import type { ItemStatus, MatchStatus } from "@/lib/types";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "neutral" | "default" | "amber" | "emerald" | "indigo" | "rose" }
> = {
  reported: { label: "Reported", variant: "neutral" },
  pending: { label: "Candidate Match", variant: "amber" },
  matched: { label: "Matched", variant: "amber" },
  verifying: { label: "Verifying", variant: "indigo" },
  verified: { label: "Verified", variant: "default" },
  handed_over: { label: "Handed Over", variant: "emerald" },
  closed: { label: "Closed", variant: "emerald" },
  rejected: { label: "Dismissed", variant: "rose" },
};

export function StatusBadge({ status }: { status: ItemStatus | MatchStatus | string }) {
  const cfg = STATUS_MAP[status] ?? { label: status, variant: "neutral" as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
