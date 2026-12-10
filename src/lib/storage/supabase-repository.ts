import { CAMPUS_ZONES } from "@/lib/constants";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type {
  AgentEvent,
  CampusZone,
  HandoffRecord,
  ItemAttributes,
  ItemCategory,
  ItemStatus,
  ItemType,
  MatchRecord,
  MatchStatus,
  PublicItem,
  ScoreBreakdown,
  VerificationChallengePublic,
  VerificationQuestion,
} from "@/lib/types";
import type { FindrRepository } from "./repository";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

function mapItemRow(row: Record<string, unknown>): PublicItem {
  return {
    id: String(row.id),
    reporterId: String(row.reporter_id),
    reporterName: String(row.reporter_name),
    type: row.type as ItemType,
    status: row.status as ItemStatus,
    title: String(row.title),
    category: row.category as ItemCategory,
    description: String(row.description),
    attributes: (row.attributes as ItemAttributes) ?? {},
    photoDataUrl: (row.photo_url as string | null) ?? null,
    zoneId: String(row.zone_id),
    pinX: Number(row.pin_x ?? 50),
    pinY: Number(row.pin_y ?? 50),
    occurredAt: String(row.occurred_at),
    containsIdRedaction: Boolean(row.contains_id_redaction),
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMatchRow(row: Record<string, unknown>): MatchRecord {
  return {
    id: String(row.id),
    lostItemId: String(row.lost_item_id),
    foundItemId: String(row.found_item_id),
    totalScore: Number(row.total_score),
    scoreBreakdown: row.score_breakdown as ScoreBreakdown,
    explanation: String(row.explanation),
    status: row.status as MatchStatus,
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export class SupabaseRepository implements FindrRepository {
  readonly backend = "supabase" as const;

  private db() {
    const client = createSupabaseServiceClient();
    if (!client) {
      throw new Error("Supabase service client is not configured.");
    }
    return client;
  }

  async getCampusZones(): Promise<CampusZone[]> {
    const { data, error } = await this.db().from("campus_zones").select("*");
    if (error || !data?.length) return CAMPUS_ZONES;
    return data.map((z) => ({
      id: String(z.id),
      name: String(z.name),
      building: String(z.building),
      mapX: Number(z.map_x),
      mapY: Number(z.map_y),
      isStaffedDesk: Boolean(z.is_staffed_desk),
      deskHours: z.desk_hours ? String(z.desk_hours) : undefined,
      isDemo: Boolean(z.is_demo),
    }));
  }

  async listItems(filter?: { type?: ItemType; status?: ItemStatus }): Promise<PublicItem[]> {
    let query = this.db()
      .from("items")
      .select(
        "id,reporter_id,reporter_name,type,status,title,category,description,attributes,photo_url,zone_id,pin_x,pin_y,occurred_at,contains_id_redaction,is_demo,created_at,updated_at"
      )
      .order("created_at", { ascending: false });

    if (filter?.type) query = query.eq("type", filter.type);
    if (filter?.status) query = query.eq("status", filter.status);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapItemRow(row as Record<string, unknown>));
  }

  async getItemById(id: string): Promise<PublicItem | null> {
    if (!isUuid(id)) return null;
    const { data, error } = await this.db()
      .from("items")
      .select(
        "id,reporter_id,reporter_name,type,status,title,category,description,attributes,photo_url,zone_id,pin_x,pin_y,occurred_at,contains_id_redaction,is_demo,created_at,updated_at"
      )
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;
    return mapItemRow(data as Record<string, unknown>);
  }

  async createItem(input: {
    item: Omit<PublicItem, "id" | "createdAt" | "updatedAt"> & { id?: string };
    secretDetail?: string;
    embedding?: number[] | null;
  }): Promise<PublicItem> {
    const db = this.db();
    const payload: Record<string, unknown> = {
      reporter_id: input.item.reporterId,
      reporter_name: input.item.reporterName,
      type: input.item.type,
      status: input.item.status,
      title: input.item.title,
      category: input.item.category,
      description: input.item.description,
      attributes: input.item.attributes,
      photo_url: input.item.photoDataUrl ?? null,
      zone_id: input.item.zoneId,
      pin_x: input.item.pinX,
      pin_y: input.item.pinY,
      occurred_at: input.item.occurredAt,
      contains_id_redaction: input.item.containsIdRedaction,
      is_demo: input.item.isDemo,
    };

    if (input.item.id) payload.id = input.item.id;
    if (input.embedding && input.embedding.length === 768) {
      payload.embedding = `[${input.embedding.join(",")}]`;
    }

    const { data, error } = await db
      .from("items")
      .insert(payload)
      .select(
        "id,reporter_id,reporter_name,type,status,title,category,description,attributes,photo_url,zone_id,pin_x,pin_y,occurred_at,contains_id_redaction,is_demo,created_at,updated_at"
      )
      .single();

    if (error) throw new Error(error.message);

    if (input.secretDetail && input.secretDetail.trim().length > 0) {
      const { error: secretError } = await db.from("item_secrets").insert({
        item_id: data.id,
        secret_detail: input.secretDetail.trim(),
      });
      if (secretError) throw new Error(secretError.message);
    }

    return mapItemRow(data as Record<string, unknown>);
  }

  async updateItemStatus(itemId: string, status: ItemStatus): Promise<PublicItem | null> {
    const { data, error } = await this.db()
      .from("items")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", itemId)
      .select(
        "id,reporter_id,reporter_name,type,status,title,category,description,attributes,photo_url,zone_id,pin_x,pin_y,occurred_at,contains_id_redaction,is_demo,created_at,updated_at"
      )
      .maybeSingle();

    if (error || !data) return null;
    return mapItemRow(data as Record<string, unknown>);
  }

  async getItemSecret(itemId: string): Promise<string | null> {
    const { data, error } = await this.db()
      .from("item_secrets")
      .select("secret_detail")
      .eq("item_id", itemId)
      .maybeSingle();

    if (error || !data) return null;
    return String(data.secret_detail);
  }

  async getItemEmbedding(itemId: string): Promise<number[] | null> {
    const { data, error } = await this.db()
      .from("items")
      .select("embedding")
      .eq("id", itemId)
      .maybeSingle();

    if (error || !data?.embedding) return null;
    if (Array.isArray(data.embedding)) return data.embedding.map(Number);
    if (typeof data.embedding === "string") {
      try {
        return JSON.parse(data.embedding) as number[];
      } catch {
        return null;
      }
    }
    return null;
  }

  async listMatchesForItem(itemId: string): Promise<MatchRecord[]> {
    if (!isUuid(itemId)) return [];
    const { data, error } = await this.db()
      .from("matches")
      .select("*")
      .or(`lost_item_id.eq.${itemId},found_item_id.eq.${itemId}`)
      .order("total_score", { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapMatchRow(row as Record<string, unknown>));
  }

  async listAllMatches(): Promise<MatchRecord[]> {
    const { data, error } = await this.db()
      .from("matches")
      .select("*")
      .order("total_score", { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapMatchRow(row as Record<string, unknown>));
  }

  async getMatchById(matchId: string): Promise<MatchRecord | null> {
    if (!isUuid(matchId)) return null;
    const { data, error } = await this.db()
      .from("matches")
      .select("*")
      .eq("id", matchId)
      .maybeSingle();

    if (error || !data) return null;
    return mapMatchRow(data as Record<string, unknown>);
  }

  async upsertMatch(
    match: Omit<MatchRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ): Promise<MatchRecord> {
    const { data, error } = await this.db()
      .from("matches")
      .upsert(
        {
          lost_item_id: match.lostItemId,
          found_item_id: match.foundItemId,
          total_score: match.totalScore,
          score_breakdown: match.scoreBreakdown,
          explanation: match.explanation,
          status: match.status,
          is_demo: match.isDemo,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "lost_item_id,found_item_id" }
      )
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return mapMatchRow(data as Record<string, unknown>);
  }

  async updateMatchStatus(matchId: string, status: MatchStatus): Promise<MatchRecord | null> {
    const { data, error } = await this.db()
      .from("matches")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", matchId)
      .select("*")
      .maybeSingle();

    if (error || !data) return null;
    return mapMatchRow(data as Record<string, unknown>);
  }

  async getChallengeByMatchId(matchId: string): Promise<VerificationChallengePublic | null> {
    const { data, error } = await this.db()
      .from("verification_challenges")
      .select("*")
      .eq("match_id", matchId)
      .maybeSingle();

    if (error || !data) return null;
    return {
      id: String(data.id),
      matchId: String(data.match_id),
      claimantId: String(data.claimant_id),
      questions: data.questions as VerificationQuestion[],
      attemptsUsed: Number(data.attempts_used),
      maxAttempts: Number(data.max_attempts),
      cooldownUntil: data.cooldown_until ? String(data.cooldown_until) : null,
      lastScore: data.last_score !== null ? Number(data.last_score) : null,
      lastFeedback: data.last_feedback ? String(data.last_feedback) : null,
      status: data.status as VerificationChallengePublic["status"],
      updatedAt: String(data.updated_at),
    };
  }

  async upsertChallenge(
    challenge: Omit<VerificationChallengePublic, "id" | "updatedAt"> & { id?: string }
  ): Promise<VerificationChallengePublic> {
    const { data, error } = await this.db()
      .from("verification_challenges")
      .upsert(
        {
          match_id: challenge.matchId,
          claimant_id: challenge.claimantId,
          questions: challenge.questions,
          attempts_used: challenge.attemptsUsed,
          max_attempts: challenge.maxAttempts,
          cooldown_until: challenge.cooldownUntil,
          last_score: challenge.lastScore,
          last_feedback: challenge.lastFeedback,
          status: challenge.status,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "match_id" }
      )
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return {
      id: String(data.id),
      matchId: String(data.match_id),
      claimantId: String(data.claimant_id),
      questions: data.questions as VerificationQuestion[],
      attemptsUsed: Number(data.attempts_used),
      maxAttempts: Number(data.max_attempts),
      cooldownUntil: data.cooldown_until ? String(data.cooldown_until) : null,
      lastScore: data.last_score !== null ? Number(data.last_score) : null,
      lastFeedback: data.last_feedback ? String(data.last_feedback) : null,
      status: data.status as VerificationChallengePublic["status"],
      updatedAt: String(data.updated_at),
    };
  }

  async getHandoffByMatchId(matchId: string): Promise<HandoffRecord | null> {
    const { data, error } = await this.db()
      .from("handoffs")
      .select("*")
      .eq("match_id", matchId)
      .maybeSingle();

    if (error || !data) return null;
    const zone = CAMPUS_ZONES.find((z) => z.id === data.desk_zone_id);
    return {
      id: String(data.id),
      matchId: String(data.match_id),
      deskZoneId: String(data.desk_zone_id),
      deskName: zone?.name ?? String(data.desk_zone_id),
      proposedWindow: String(data.proposed_window),
      pickupCode: String(data.pickup_code),
      guidance: (data.guidance as string[]) ?? [],
      ownerMessage: String(data.owner_message),
      finderMessage: String(data.finder_message),
      status: data.status as HandoffRecord["status"],
      confirmedByStaffName: data.confirmed_by_staff_name
        ? String(data.confirmed_by_staff_name)
        : null,
      handedOverAt: data.handed_over_at ? String(data.handed_over_at) : null,
      closedAt: data.closed_at ? String(data.closed_at) : null,
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
    };
  }

  async upsertHandoff(
    handoff: Omit<HandoffRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ): Promise<HandoffRecord> {
    const { data, error } = await this.db()
      .from("handoffs")
      .upsert(
        {
          match_id: handoff.matchId,
          desk_zone_id: handoff.deskZoneId,
          proposed_window: handoff.proposedWindow,
          pickup_code: handoff.pickupCode,
          guidance: handoff.guidance,
          owner_message: handoff.ownerMessage,
          finder_message: handoff.finderMessage,
          status: handoff.status,
          confirmed_by_staff_name: handoff.confirmedByStaffName ?? null,
          handed_over_at: handoff.handedOverAt ?? null,
          closed_at: handoff.closedAt ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "match_id" }
      )
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return {
      ...handoff,
      id: String(data.id),
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
    };
  }

  async listAgentEventsForItem(itemId: string): Promise<AgentEvent[]> {
    if (!isUuid(itemId)) return [];
    const { data, error } = await this.db()
      .from("agent_events")
      .select("*")
      .eq("item_id", itemId)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map((e) => ({
      id: String(e.id),
      itemId: String(e.item_id),
      matchId: e.match_id ? String(e.match_id) : null,
      agent: e.agent as AgentEvent["agent"],
      action: String(e.action),
      rationale: String(e.rationale),
      mode: e.mode as AgentEvent["mode"],
      createdAt: String(e.created_at),
    }));
  }

  async listAllAgentEvents(): Promise<AgentEvent[]> {
    const { data, error } = await this.db()
      .from("agent_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw new Error(error.message);
    return (data ?? []).map((e) => ({
      id: String(e.id),
      itemId: String(e.item_id),
      matchId: e.match_id ? String(e.match_id) : null,
      agent: e.agent as AgentEvent["agent"],
      action: String(e.action),
      rationale: String(e.rationale),
      mode: e.mode as AgentEvent["mode"],
      createdAt: String(e.created_at),
    }));
  }

  async addAgentEvent(event: Omit<AgentEvent, "id" | "createdAt">): Promise<AgentEvent> {
    const { data, error } = await this.db()
      .from("agent_events")
      .insert({
        item_id: event.itemId,
        match_id: event.matchId ?? null,
        agent: event.agent,
        action: event.action,
        rationale: event.rationale,
        mode: event.mode,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return {
      id: String(data.id),
      itemId: String(data.item_id),
      matchId: data.match_id ? String(data.match_id) : null,
      agent: data.agent as AgentEvent["agent"],
      action: String(data.action),
      rationale: String(data.rationale),
      mode: data.mode as AgentEvent["mode"],
      createdAt: String(data.created_at),
    };
  }
}
