import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const repo = getRepository();

  const match = await repo.getMatchById(id);
  if (!match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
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

  // Combine & deduplicate agent events relevant to this match
  const seen = new Set<string>();
  const events = [...lostEvents, ...foundEvents]
    .filter((e) => {
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    })
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

  return NextResponse.json({
    backend: repo.backend,
    match,
    lostItem,
    foundItem,
    challenge,
    handoff,
    zones,
    events,
  });
}
