import { NextRequest, NextResponse } from "next/server";
import { buildProposedHandoff } from "@/lib/agents/handoff";
import { getSessionActor } from "@/lib/auth/session";
import { getRepository } from "@/lib/storage";
import { staffActionSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ matchId: string }> }
) {
  const actor = await getSessionActor();
  if (!actor.authenticated || (actor.role !== "staff" && actor.role !== "admin")) {
    return NextResponse.json(
      { error: "Staff or Admin role required for desk overrides." },
      { status: 403 }
    );
  }

  const { matchId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = staffActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid staff action", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const match = await repo.getMatchById(matchId);
  if (!match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  const [lostItem, foundItem, zones] = await Promise.all([
    repo.getItemById(match.lostItemId),
    repo.getItemById(match.foundItemId),
    repo.getCampusZones(),
  ]);

  if (!lostItem || !foundItem) {
    return NextResponse.json({ error: "Associated items not found" }, { status: 404 });
  }

  const noteSuffix = parsed.data.note ? ` Note: ${parsed.data.note}` : "";

  switch (parsed.data.action) {
    case "force_match_verify": {
      await repo.updateMatchStatus(match.id, "verified");
      await repo.updateItemStatus(lostItem.id, "verified");
      await repo.updateItemStatus(foundItem.id, "verified");
      const existing = await repo.getHandoffByMatchId(match.id);
      const handoff =
        existing ??
        (await repo.upsertHandoff(buildProposedHandoff(match.id, lostItem, foundItem, zones)));
      await repo.addAgentEvent({
        itemId: lostItem.id,
        matchId: match.id,
        agent: "orchestrator",
        action: "Staff verified ownership in-person",
        rationale: `${actor.name} approved desk verification and unlocked handoff code ${handoff.pickupCode}.${noteSuffix}`,
        mode: "deterministic",
      });
      return NextResponse.json({ ok: true, status: "verified", handoff });
    }
    case "confirm_handoff": {
      const existing =
        (await repo.getHandoffByMatchId(match.id)) ??
        buildProposedHandoff(match.id, lostItem, foundItem, zones);
      const handoff = await repo.upsertHandoff({
        ...existing,
        status: "handed_over",
        confirmedByStaffName: actor.name,
        handedOverAt: new Date().toISOString(),
      });
      await repo.updateMatchStatus(match.id, "handed_over");
      await repo.updateItemStatus(lostItem.id, "handed_over");
      await repo.updateItemStatus(foundItem.id, "handed_over");
      await repo.addAgentEvent({
        itemId: lostItem.id,
        matchId: match.id,
        agent: "handoff",
        action: "Staff confirmed physical handover",
        rationale: `${actor.name} verified photo ID at ${handoff.deskName} and released the item.${noteSuffix}`,
        mode: "deterministic",
      });
      return NextResponse.json({ ok: true, status: "handed_over", handoff });
    }
    case "close_case": {
      const existing = await repo.getHandoffByMatchId(match.id);
      if (existing) {
        await repo.upsertHandoff({
          ...existing,
          status: "closed",
          closedAt: new Date().toISOString(),
        });
      }
      await repo.updateMatchStatus(match.id, "closed");
      await repo.updateItemStatus(lostItem.id, "closed");
      await repo.updateItemStatus(foundItem.id, "closed");
      await repo.addAgentEvent({
        itemId: lostItem.id,
        matchId: match.id,
        agent: "orchestrator",
        action: "Case closed by staff",
        rationale: `${actor.name} marked the recovery case closed.${noteSuffix}`,
        mode: "deterministic",
      });
      return NextResponse.json({ ok: true, status: "closed" });
    }
    case "reject_match": {
      await repo.updateMatchStatus(match.id, "rejected");
      await repo.updateItemStatus(lostItem.id, "reported");
      await repo.updateItemStatus(foundItem.id, "reported");
      await repo.addAgentEvent({
        itemId: lostItem.id,
        matchId: match.id,
        agent: "orchestrator",
        action: "Candidate match dismissed by staff",
        rationale: `${actor.name} rejected the candidate match and returned items to open search.${noteSuffix}`,
        mode: "deterministic",
      });
      return NextResponse.json({ ok: true, status: "rejected" });
    }
    case "reset_verification_cooldown": {
      const existing = await repo.getChallengeByMatchId(match.id);
      if (existing) {
        await repo.upsertChallenge({
          ...existing,
          attemptsUsed: 0,
          cooldownUntil: null,
          status: "pending",
          lastFeedback: `Cooldown cleared by ${actor.name}.`,
        });
      }
      await repo.addAgentEvent({
        itemId: lostItem.id,
        matchId: match.id,
        agent: "verifier",
        action: "Verification cooldown reset by staff",
        rationale: `${actor.name} reset verification attempt counter.${noteSuffix}`,
        mode: "deterministic",
      });
      return NextResponse.json({ ok: true });
    }
  }
}
