import { NextResponse } from "next/server";
import { getRepository } from "@/lib/storage";

export async function GET() {
  const repo = getRepository();
  const [matches, items, zones] = await Promise.all([
    repo.listAllMatches(),
    repo.listItems(),
    repo.getCampusZones(),
  ]);

  const enriched = matches
    .map((match) => ({
      ...match,
      lostItem: items.find((i) => i.id === match.lostItemId) ?? null,
      foundItem: items.find((i) => i.id === match.foundItemId) ?? null,
    }))
    .filter((m) => m.lostItem && m.foundItem);

  return NextResponse.json({
    backend: repo.backend,
    matches: enriched,
    zones,
  });
}
