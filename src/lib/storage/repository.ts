import type {
  AgentEvent,
  CampusZone,
  HandoffRecord,
  ItemStatus,
  ItemType,
  MatchRecord,
  MatchStatus,
  PublicItem,
  VerificationChallengePublic,
} from "@/lib/types";

export interface FindrRepository {
  readonly backend: "supabase" | "local-demo";
  getCampusZones(): Promise<CampusZone[]>;
  listItems(filter?: { type?: ItemType; status?: ItemStatus }): Promise<PublicItem[]>;
  getItemById(id: string): Promise<PublicItem | null>;
  createItem(input: {
    item: Omit<PublicItem, "id" | "createdAt" | "updatedAt"> & { id?: string };
    secretDetail?: string;
    embedding?: number[] | null;
  }): Promise<PublicItem>;
  updateItemStatus(itemId: string, status: ItemStatus): Promise<PublicItem | null>;
  getItemSecret(itemId: string): Promise<string | null>;
  getItemEmbedding(itemId: string): Promise<number[] | null>;
  listMatchesForItem(itemId: string): Promise<MatchRecord[]>;
  listAllMatches(): Promise<MatchRecord[]>;
  getMatchById(matchId: string): Promise<MatchRecord | null>;
  upsertMatch(
    match: Omit<MatchRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ): Promise<MatchRecord>;
  updateMatchStatus(matchId: string, status: MatchStatus): Promise<MatchRecord | null>;
  getChallengeByMatchId(matchId: string): Promise<VerificationChallengePublic | null>;
  upsertChallenge(
    challenge: Omit<VerificationChallengePublic, "id" | "updatedAt"> & { id?: string }
  ): Promise<VerificationChallengePublic>;
  getHandoffByMatchId(matchId: string): Promise<HandoffRecord | null>;
  upsertHandoff(
    handoff: Omit<HandoffRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ): Promise<HandoffRecord>;
  listAgentEventsForItem(itemId: string): Promise<AgentEvent[]>;
  listAllAgentEvents(): Promise<AgentEvent[]>;
  addAgentEvent(event: Omit<AgentEvent, "id" | "createdAt">): Promise<AgentEvent>;
  resetDemoState?(): Promise<void>;
}
