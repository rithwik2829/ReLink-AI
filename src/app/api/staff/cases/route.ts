import { NextResponse } from "next/server";
import { getRepository } from "@/lib/storage";

export async function GET() {
  const repo = getRepository();
  const [items, matches, zones, events] = await Promise.all([
    repo.listItems(),
    repo.listAllMatches(),
    repo.getCampusZones(),
    repo.listAllAgentEvents(),
  ]);

  const totalItems = items.length;
  const openItems = items.filter((i) => i.status !== "closed" && i.status !== "handed_over").length;
  const matchedItems = items.filter((i) =>
    ["matched", "verifying", "verified", "handed_over", "closed"].includes(i.status)
  ).length;
  const returnedItems = items.filter(
    (i) => i.status === "handed_over" || i.status === "closed"
  ).length;

  const matchRatePct = totalItems > 0 ? Math.round((matchedItems / totalItems) * 100) : 0;

  const enrichedMatches = matches.map((m) => ({
    ...m,
    lostItem: items.find((i) => i.id === m.lostItemId) ?? null,
    foundItem: items.find((i) => i.id === m.foundItemId) ?? null,
  }));

  const zoneCounts = zones.map((z) => ({
    zoneId: z.id,
    name: z.name,
    isStaffedDesk: z.isStaffedDesk,
    count: items.filter((i) => i.zoneId === z.id).length,
  }));

  return NextResponse.json({
    backend: repo.backend,
    metrics: {
      totalItems,
      openItems,
      matchedItems,
      returnedItems,
      matchRatePct,
      totalMatches: matches.length,
    },
    zoneCounts,
    matches: enrichedMatches,
    items,
    recentEvents: events.slice(0, 20),
  });
}
