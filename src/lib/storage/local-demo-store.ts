import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { CAMPUS_ZONES } from "@/lib/constants";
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
import type { FindrRepository } from "./repository";

interface LocalStoreShape {
  zones: CampusZone[];
  items: PublicItem[];
  secrets: Record<string, string>;
  embeddings: Record<string, number[]>;
  matches: MatchRecord[];
  challenges: VerificationChallengePublic[];
  handoffs: HandoffRecord[];
  agentEvents: AgentEvent[];
}

const STORE_PATH = path.join(process.cwd(), ".findr-demo-data.json");

function buildInitialDemoData(): LocalStoreShape {
  const now = Date.now();
  const isoAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

  const items: PublicItem[] = [
    {
      id: "11111111-1111-4111-8111-111111111101",
      reporterId: "demo-user-alex",
      reporterName: "Alex Rivera (Demo)",
      type: "lost",
      status: "matched",
      title: "Matte Black Sony WH-1000XM5 Headphones (Demo)",
      category: "electronics",
      description:
        "Left my matte black Sony WH-1000XM5 over-ear headphones in their charcoal zip case near the Engineering Quad benches after morning lecture.",
      attributes: {
        color: "Matte Black",
        brand: "Sony",
        material: "Matte polymer / vegan leather",
        distinguishingMarks: "Light scuff on left earcup hinge; stored in charcoal hard case",
        visibleText: "SONY",
      },
      photoDataUrl: null,
      zoneId: "zone-eng-quad",
      pinX: 31,
      pinY: 38,
      occurredAt: isoAgo(6),
      containsIdRedaction: false,
      isDemo: true,
      createdAt: isoAgo(5.8),
      updatedAt: isoAgo(3),
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      reporterId: "demo-user-sam",
      reporterName: "Sam Chen (Demo)",
      type: "found",
      status: "matched",
      title: "Black Over-Ear Sony Headphones in Hard Case (Demo)",
      category: "electronics",
      description:
        "Found black Sony wireless headphones zipped inside a dark grey fabric hard case on a table by the Science Library Café entrance.",
      attributes: {
        color: "Black",
        brand: "Sony",
        material: "Matte polymer & fabric case",
        distinguishingMarks: "Scuff mark on left hinge; zipper pouch has small personal items inside",
        visibleText: "SONY",
      },
      photoDataUrl: null,
      zoneId: "zone-sci-library",
      pinX: 43,
      pinY: 41,
      occurredAt: isoAgo(3),
      containsIdRedaction: false,
      isDemo: true,
      createdAt: isoAgo(2.9),
      updatedAt: isoAgo(2.9),
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      reporterId: "demo-user-alex",
      reporterName: "Alex Rivera (Demo)",
      type: "lost",
      status: "reported",
      title: "Insulated Teal Hydro Flask 32oz Bottle (Demo)",
      category: "accessories",
      description:
        "Wide-mouth teal insulated water bottle with a matte black carabiner lid left outside Main Auditorium seating row D.",
      attributes: {
        color: "Teal",
        brand: "Hydro Flask",
        material: "Stainless Steel",
        distinguishingMarks: "Small dent near base and mountain outline decal",
        visibleText: "Hydro Flask",
      },
      photoDataUrl: null,
      zoneId: "zone-auditorium",
      pinX: 71,
      pinY: 35,
      occurredAt: isoAgo(14),
      containsIdRedaction: false,
      isDemo: true,
      createdAt: isoAgo(13.5),
      updatedAt: isoAgo(13.5),
    },
    {
      id: "44444444-4444-4444-8444-444444444404",
      reporterId: "demo-user-sam",
      reporterName: "Sam Chen (Demo)",
      type: "found",
      status: "reported",
      title: "Silver Keyring with Brass Tag & Green Tile Tracker (Demo)",
      category: "keys",
      description:
        "Found a keyring with two silver house keys, a brass locker tag, and a sage-green Bluetooth tracker near the Student Union atrium.",
      attributes: {
        color: "Silver & Sage Green",
        brand: "Tile",
        material: "Metal / Plastic",
        distinguishingMarks: "Numbered brass tag on split ring",
        visibleText: "Tile",
      },
      photoDataUrl: null,
      zoneId: "zone-student-union",
      pinX: 55,
      pinY: 55,
      occurredAt: isoAgo(2),
      containsIdRedaction: false,
      isDemo: true,
      createdAt: isoAgo(1.9),
      updatedAt: isoAgo(1.9),
    },
  ];

  const secrets: Record<string, string> = {
    "22222222-2222-4222-8222-222222222202":
      "Two yellow Dunlop guitar picks and a folded green library receipt tucked inside the inner mesh pocket",
    "44444444-4444-4444-8444-444444444404":
      "Brass tag is stamped with locker number 418 and has a tiny red enamel dot on the back",
  };

  const matches: MatchRecord[] = [
    {
      id: "55555555-5555-4555-8555-555555555505",
      lostItemId: "11111111-1111-4111-8111-111111111101",
      foundItemId: "22222222-2222-4222-8222-222222222202",
      totalScore: 0.86,
      scoreBreakdown: {
        textScore: 0.84,
        categoryScore: 1,
        locationScore: 0.72,
        timeScore: 1,
        embeddingScore: null,
        weights: { text: 0.45, category: 0.25, location: 0.15, time: 0.15 },
        distanceMetersEstimate: 149,
        timeDeltaHours: 3,
        reasons: [
          "Description & trait overlap: 84%",
          "Exact category match (electronics)",
          "~149m between Engineering Quad and Science Library & Café",
          "Found 3.0h after item was reported lost.",
        ],
      },
      explanation:
        "Description & trait overlap: 84% • Exact category match (electronics) • ~149m between Engineering Quad and Science Library & Café • Found 3.0h after item was reported lost.",
      status: "pending",
      isDemo: true,
      createdAt: isoAgo(2.8),
      updatedAt: isoAgo(2.8),
    },
  ];

  const agentEvents: AgentEvent[] = [
    {
      id: "evt-demo-1",
      itemId: "11111111-1111-4111-8111-111111111101",
      matchId: null,
      agent: "orchestrator",
      action: "Lost report registered (Demo)",
      rationale: "Validated payload and indexed item into Engineering Quad search pool.",
      mode: "deterministic",
      createdAt: isoAgo(5.8),
    },
    {
      id: "evt-demo-2",
      itemId: "22222222-2222-4222-8222-222222222202",
      matchId: null,
      agent: "orchestrator",
      action: "Found report registered with sealed secret (Demo)",
      rationale: "Finder-only verification detail stored strictly server-side outside public DTOs.",
      mode: "deterministic",
      createdAt: isoAgo(2.9),
    },
    {
      id: "evt-demo-3",
      itemId: "11111111-1111-4111-8111-111111111101",
      matchId: "55555555-5555-4555-8555-555555555505",
      agent: "matcher",
      action: "Candidate match scored at 86% (Demo)",
      rationale:
        "Matched Sony WH-1000XM5 (Engineering Quad) with black Sony headphones found 3.0h later at Science Library & Café.",
      mode: "deterministic",
      createdAt: isoAgo(2.8),
    },
    {
      id: "evt-demo-4",
      itemId: "22222222-2222-4222-8222-222222222202",
      matchId: "55555555-5555-4555-8555-555555555505",
      agent: "matcher",
      action: "Linked to lost report #1101 (86%)",
      rationale:
        "Cross-checked category, Sony brand, scuff trait, ~149m proximity, and valid post-loss timestamp.",
      mode: "deterministic",
      createdAt: isoAgo(2.8),
    },
  ];

  return {
    zones: CAMPUS_ZONES,
    items,
    secrets,
    embeddings: {},
    matches,
    challenges: [],
    handoffs: [],
    agentEvents,
  };
}

function readStore(): LocalStoreShape {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as LocalStoreShape;
      if (parsed && Array.isArray(parsed.items)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh demo seed if file unreadable
  }
  const initial = buildInitialDemoData();
  writeStore(initial);
  return initial;
}

function writeStore(data: LocalStoreShape): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    // Ignore write failure in read-only environments
  }
}

export class LocalDemoRepository implements FindrRepository {
  readonly backend = "local-demo" as const;

  async getCampusZones(): Promise<CampusZone[]> {
    return readStore().zones;
  }

  async listItems(filter?: { type?: ItemType; status?: ItemStatus }): Promise<PublicItem[]> {
    const store = readStore();
    return store.items
      .filter((item) => {
        if (filter?.type && item.type !== filter.type) return false;
        if (filter?.status && item.status !== filter.status) return false;
        return true;
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async getItemById(id: string): Promise<PublicItem | null> {
    return readStore().items.find((i) => i.id === id) ?? null;
  }

  async createItem(input: {
    item: Omit<PublicItem, "id" | "createdAt" | "updatedAt"> & { id?: string };
    secretDetail?: string;
    embedding?: number[] | null;
  }): Promise<PublicItem> {
    const store = readStore();
    const now = new Date().toISOString();
    const created: PublicItem = {
      ...input.item,
      id: input.item.id ?? crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    store.items.unshift(created);
    if (input.secretDetail && input.secretDetail.trim().length > 0) {
      store.secrets[created.id] = input.secretDetail.trim();
    }
    if (input.embedding && input.embedding.length > 0) {
      store.embeddings[created.id] = input.embedding;
    }
    writeStore(store);
    return created;
  }

  async updateItemStatus(itemId: string, status: ItemStatus): Promise<PublicItem | null> {
    const store = readStore();
    const target = store.items.find((i) => i.id === itemId);
    if (!target) return null;
    target.status = status;
    target.updatedAt = new Date().toISOString();
    writeStore(store);
    return target;
  }

  async getItemSecret(itemId: string): Promise<string | null> {
    return readStore().secrets[itemId] ?? null;
  }

  async getItemEmbedding(itemId: string): Promise<number[] | null> {
    return readStore().embeddings[itemId] ?? null;
  }

  async listMatchesForItem(itemId: string): Promise<MatchRecord[]> {
    return readStore()
      .matches.filter((m) => m.lostItemId === itemId || m.foundItemId === itemId)
      .sort((a, b) => b.totalScore - a.totalScore);
  }

  async listAllMatches(): Promise<MatchRecord[]> {
    return readStore().matches.sort((a, b) => b.totalScore - a.totalScore);
  }

  async getMatchById(matchId: string): Promise<MatchRecord | null> {
    return readStore().matches.find((m) => m.id === matchId) ?? null;
  }

  async upsertMatch(
    match: Omit<MatchRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ): Promise<MatchRecord> {
    const store = readStore();
    const now = new Date().toISOString();
    const existing = store.matches.find(
      (m) =>
        m.id === match.id ||
        (m.lostItemId === match.lostItemId && m.foundItemId === match.foundItemId)
    );
    if (existing) {
      existing.totalScore = match.totalScore;
      existing.scoreBreakdown = match.scoreBreakdown;
      existing.explanation = match.explanation;
      existing.status = match.status;
      existing.updatedAt = now;
      writeStore(store);
      return existing;
    }
    const created: MatchRecord = {
      ...match,
      id: match.id ?? crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    store.matches.unshift(created);
    writeStore(store);
    return created;
  }

  async updateMatchStatus(matchId: string, status: MatchStatus): Promise<MatchRecord | null> {
    const store = readStore();
    const match = store.matches.find((m) => m.id === matchId);
    if (!match) return null;
    match.status = status;
    match.updatedAt = new Date().toISOString();
    writeStore(store);
    return match;
  }

  async getChallengeByMatchId(matchId: string): Promise<VerificationChallengePublic | null> {
    return readStore().challenges.find((c) => c.matchId === matchId) ?? null;
  }

  async upsertChallenge(
    challenge: Omit<VerificationChallengePublic, "id" | "updatedAt"> & { id?: string }
  ): Promise<VerificationChallengePublic> {
    const store = readStore();
    const now = new Date().toISOString();
    const existingIdx = store.challenges.findIndex((c) => c.matchId === challenge.matchId);
    const saved: VerificationChallengePublic = {
      ...challenge,
      id:
        challenge.id ??
        (existingIdx >= 0 ? store.challenges[existingIdx].id : crypto.randomUUID()),
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      store.challenges[existingIdx] = saved;
    } else {
      store.challenges.push(saved);
    }
    writeStore(store);
    return saved;
  }

  async getHandoffByMatchId(matchId: string): Promise<HandoffRecord | null> {
    return readStore().handoffs.find((h) => h.matchId === matchId) ?? null;
  }

  async upsertHandoff(
    handoff: Omit<HandoffRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ): Promise<HandoffRecord> {
    const store = readStore();
    const now = new Date().toISOString();
    const existingIdx = store.handoffs.findIndex((h) => h.matchId === handoff.matchId);
    const saved: HandoffRecord = {
      ...handoff,
      id:
        handoff.id ??
        (existingIdx >= 0 ? store.handoffs[existingIdx].id : crypto.randomUUID()),
      createdAt: existingIdx >= 0 ? store.handoffs[existingIdx].createdAt : now,
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      store.handoffs[existingIdx] = saved;
    } else {
      store.handoffs.push(saved);
    }
    writeStore(store);
    return saved;
  }

  async listAgentEventsForItem(itemId: string): Promise<AgentEvent[]> {
    return readStore()
      .agentEvents.filter((e) => e.itemId === itemId)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  }

  async listAllAgentEvents(): Promise<AgentEvent[]> {
    return readStore().agentEvents.sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
  }

  async addAgentEvent(event: Omit<AgentEvent, "id" | "createdAt">): Promise<AgentEvent> {
    const store = readStore();
    const created: AgentEvent = {
      ...event,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    store.agentEvents.push(created);
    writeStore(store);
    return created;
  }

  async resetDemoState(): Promise<void> {
    writeStore(buildInitialDemoData());
  }
}
