import { HomeHubClient } from "@/components/home-hub-client";
import { getRepository } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const repo = getRepository();
  const [items, matches, zones] = await Promise.all([
    repo.listItems(),
    repo.listAllMatches(),
    repo.getCampusZones(),
  ]);

  const enrichedMatches = matches
    .filter((m) => m.status !== "rejected")
    .map((m) => ({
      ...m,
      lostItem: items.find((i) => i.id === m.lostItemId) ?? null,
      foundItem: items.find((i) => i.id === m.foundItemId) ?? null,
    }))
    .filter((m) => m.lostItem && m.foundItem);

  return (
    <HomeHubClient
      initialItems={items}
      initialMatches={enrichedMatches}
      zones={zones}
    />
  );
}
