import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildProposedHandoff } from "@/lib/agents/handoff";
import { getSessionActor } from "@/lib/auth/session";
import { getRepository } from "@/lib/storage";
import { createHandoffSchema } from "@/lib/validation";

const handoffActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("schedule"),
    deskZoneId: createHandoffSchema.shape.deskZoneId,
    proposedWindow: createHandoffSchema.shape.proposedWindow,
  }),
  z.object({
    action: z.literal("mark_handed_over"),
  }),
  z.object({
    action: z.literal("close_case"),
  }),
]);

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
  const handoff = await repo.getHandoffByMatchId(id);
  if (!handoff) {
    return NextResponse.json(
      { error: "Handoff is locked until ownership verification passes." },
      { status: 403 }
    );
  }
  return NextResponse.json({ handoff });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const actor = await getSessionActor();
  if (!actor.authenticated) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const repo = getRepository();
  const match = await repo.getMatchById(id);
  if (!match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  const isVerifiedOrLater = ["verified", "handed_over", "closed"].includes(match.status);
  if (!isVerifiedOrLater) {
    return NextResponse.json(
      { error: "Handoff actions require passed ownership verification first." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = handoffActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid handoff action", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [lostItem, foundItem, zones] = await Promise.all([
    repo.getItemById(match.lostItemId),
    repo.getItemById(match.foundItemId),
    repo.getCampusZones(),
  ]);

  if (!lostItem || !foundItem) {
    return NextResponse.json({ error: "Items missing for match" }, { status: 404 });
  }

  let handoff =
    (await repo.getHandoffByMatchId(id)) ??
    (await repo.upsertHandoff(buildProposedHandoff(id, lostItem, foundItem, zones)));

  if (parsed.data.action === "schedule") {
    const scheduleData = parsed.data;
    const desk = zones.find((z) => z.id === scheduleData.deskZoneId && z.isStaffedDesk);
    if (!desk) {
      return NextResponse.json(
        { error: "Selected desk is not a staffed campus pickup desk." },
        { status: 400 }
      );
    }
    const updatedDraft = buildProposedHandoff(id, lostItem, foundItem, zones, {
      deskZoneId: desk.id,
      proposedWindow: scheduleData.proposedWindow,
    });
    handoff = await repo.upsertHandoff({
      ...handoff,
      deskZoneId: updatedDraft.deskZoneId,
      deskName: updatedDraft.deskName,
      proposedWindow: updatedDraft.proposedWindow,
      ownerMessage: updatedDraft.ownerMessage,
      finderMessage: updatedDraft.finderMessage,
      status: "scheduled",
    });

    await repo.addAgentEvent({
      itemId: lostItem.id,
      matchId: id,
      agent: "handoff",
      action: `Pickup scheduled at ${desk.name}`,
      rationale: `Confirmed daytime pickup window (${scheduleData.proposedWindow}) with code ${handoff.pickupCode}.`,
      mode: "deterministic",
    });
    return NextResponse.json({ handoff });
  }

  if (parsed.data.action === "mark_handed_over") {
    handoff = await repo.upsertHandoff({
      ...handoff,
      status: "handed_over",
      confirmedByStaffName: actor.role === "staff" || actor.role === "admin" ? actor.name : null,
      handedOverAt: new Date().toISOString(),
    });
    await repo.updateMatchStatus(id, "handed_over");
    await repo.updateItemStatus(lostItem.id, "handed_over");
    await repo.updateItemStatus(foundItem.id, "handed_over");

    await repo.addAgentEvent({
      itemId: lostItem.id,
      matchId: id,
      agent: "handoff",
      action: "Physical handoff recorded",
      rationale: `${actor.name} confirmed item handover at ${handoff.deskName} using pickup code ${handoff.pickupCode}.`,
      mode: "deterministic",
    });
    return NextResponse.json({ handoff });
  }

  // close_case
  handoff = await repo.upsertHandoff({
    ...handoff,
    status: "closed",
    handedOverAt: handoff.handedOverAt ?? new Date().toISOString(),
    closedAt: new Date().toISOString(),
  });
  await repo.updateMatchStatus(id, "closed");
  await repo.updateItemStatus(lostItem.id, "closed");
  await repo.updateItemStatus(foundItem.id, "closed");

  await repo.addAgentEvent({
    itemId: lostItem.id,
    matchId: id,
    agent: "orchestrator",
    action: "Case closed & resolved",
    rationale: "Recovery lifecycle completed (reported -> matched -> verifying -> verified -> handed over -> closed).",
    mode: "deterministic",
  });

  return NextResponse.json({ handoff });
}
