import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const repo = getRepository();

  const item = await repo.getItemById(id);
  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const [matches, events, zones, allItems] = await Promise.all([
    repo.listMatchesForItem(item.id),
    repo.listAgentEventsForItem(item.id),
    repo.getCampusZones(),
    repo.listItems(),
  ]);

  const enrichedMatches = matches.map((m) => {
    const counterpartId = m.lostItemId === item.id ? m.foundItemId : m.lostItemId;
    const counterpart = allItems.find((i) => i.id === counterpartId) ?? null;
    return {
      ...m,
      counterpart,
    };
  });

  const hasSecretOnServer = item.type === "found" ? Boolean(await repo.getItemSecret(item.id)) : false;

  return NextResponse.json({
    backend: repo.backend,
    item,
    hasSecretOnServer,
    zone: zones.find((z) => z.id === item.zoneId) ?? null,
    matches: enrichedMatches,
    events,
  });
}
