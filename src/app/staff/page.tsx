import { StaffDashboardClient } from "@/components/staff-dashboard-client";
import { getSessionActor } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { getRepository } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const [actor, repo] = await Promise.all([getSessionActor(), Promise.resolve(getRepository())]);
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

  return (
    <StaffDashboardClient
      actorRole={actor.role}
      isDemoMode={!isSupabaseConfigured()}
      metrics={{
        totalItems,
        openItems,
        matchedItems,
        returnedItems,
        matchRatePct,
        totalMatches: matches.length,
      }}
      zoneCounts={zoneCounts}
      matches={enrichedMatches}
      recentEvents={events.slice(0, 12)}
    />
  );
}
