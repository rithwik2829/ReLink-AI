import crypto from "node:crypto";
import { CAMPUS_ZONES, SAFE_HANDOFF_GUIDANCE } from "@/lib/constants";
import type { CampusZone, HandoffRecord, PublicItem } from "@/lib/types";

export function selectNearestStaffedDesk(
  foundItem: PublicItem,
  zones: CampusZone[] = CAMPUS_ZONES
): CampusZone {
  const staffed = zones.filter((z) => z.isStaffedDesk);
  if (staffed.length === 0) return zones[0];

  let best = staffed[0];
  let bestDist = Infinity;

  for (const desk of staffed) {
    const dist = Math.hypot(desk.mapX - foundItem.pinX, desk.mapY - foundItem.pinY);
    if (dist < bestDist) {
      bestDist = dist;
      best = desk;
    }
  }
  return best;
}

export function generatePickupCode(): string {
  return `RLK-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

export function buildProposedHandoff(
  matchId: string,
  lostItem: PublicItem,
  foundItem: PublicItem,
  zones: CampusZone[] = CAMPUS_ZONES,
  overrides?: { deskZoneId?: string; proposedWindow?: string }
): Omit<HandoffRecord, "id" | "createdAt" | "updatedAt"> {
  const desk =
    (overrides?.deskZoneId && zones.find((z) => z.id === overrides.deskZoneId && z.isStaffedDesk)) ||
    selectNearestStaffedDesk(foundItem, zones);

  const proposedWindow =
    overrides?.proposedWindow?.trim() ||
    `Tomorrow · 10:00–16:00 (${desk.deskHours ?? "Daytime Desk Hours"})`;

  const pickupCode = generatePickupCode();

  return {
    matchId,
    deskZoneId: desk.id,
    deskName: `${desk.name} (${desk.building})`,
    proposedWindow,
    pickupCode,
    guidance: SAFE_HANDOFF_GUIDANCE,
    ownerMessage: `Your ownership of "${foundItem.title}" is verified. Visit ${desk.name} (${desk.building}) during ${proposedWindow} with photo ID and present pickup code ${pickupCode}.`,
    finderMessage: `Ownership for "${foundItem.title}" has been verified by ReLink AI. Please bring or confirm custody at ${desk.name} (${desk.building}) for daytime desk pickup (code ${pickupCode}). Personal contact info stays private.`,
    status: "proposed",
    confirmedByStaffName: null,
    handedOverAt: null,
    closedAt: null,
  };
}
