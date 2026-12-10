export type UserRole = "user" | "staff" | "admin";

export type ItemType = "lost" | "found";

export type ItemStatus =
  | "reported"
  | "matched"
  | "verifying"
  | "verified"
  | "handed_over"
  | "closed";

export type ItemCategory =
  | "electronics"
  | "keys"
  | "wallet_bag"
  | "clothing"
  | "accessories"
  | "books_notes"
  | "id_card"
  | "other";

export interface ItemAttributes {
  color?: string;
  brand?: string;
  material?: string;
  distinguishingMarks?: string;
  visibleText?: string;
}

export interface CampusZone {
  id: string;
  name: string;
  building: string;
  mapX: number; // percentage 0..100
  mapY: number; // percentage 0..100
  isStaffedDesk: boolean;
  deskHours?: string;
  isDemo: boolean;
}

export interface PublicItem {
  id: string;
  reporterId: string;
  reporterName: string;
  type: ItemType;
  status: ItemStatus;
  title: string;
  category: ItemCategory;
  description: string;
  attributes: ItemAttributes;
  photoDataUrl?: string | null;
  zoneId: string;
  pinX: number;
  pinY: number;
  occurredAt: string; // ISO string
  containsIdRedaction: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Server-only secret record. Never serialize or return to claimant browsers.
 */
export interface ItemSecretRecord {
  itemId: string;
  secretDetail: string;
  createdAt: string;
}

export interface ScoreBreakdown {
  textScore: number; // 0..1
  categoryScore: number; // 0..1
  locationScore: number; // 0..1
  timeScore: number; // 0..1
  embeddingScore?: number | null; // 0..1 when real Gemini embeddings exist
  weights: {
    text: number;
    category: number;
    location: number;
    time: number;
    embedding?: number;
  };
  distanceMetersEstimate: number;
  timeDeltaHours: number;
  reasons: string[];
}

export type MatchStatus =
  | "pending"
  | "verifying"
  | "verified"
  | "rejected"
  | "handed_over"
  | "closed";

export interface MatchRecord {
  id: string;
  lostItemId: string;
  foundItemId: string;
  totalScore: number;
  scoreBreakdown: ScoreBreakdown;
  explanation: string;
  status: MatchStatus;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationQuestion {
  id: string;
  prompt: string;
  hint: string;
  focus: "secret" | "attribute" | "context";
}

export type VerificationStatus = "pending" | "passed" | "failed" | "locked";

export interface VerificationChallengePublic {
  id: string;
  matchId: string;
  claimantId: string;
  questions: VerificationQuestion[];
  attemptsUsed: number;
  maxAttempts: number;
  cooldownUntil: string | null;
  lastScore: number | null;
  lastFeedback: string | null;
  status: VerificationStatus;
  updatedAt: string;
}

export type HandoffStatus = "proposed" | "scheduled" | "handed_over" | "closed";

export interface HandoffRecord {
  id: string;
  matchId: string;
  deskZoneId: string;
  deskName: string;
  proposedWindow: string;
  pickupCode: string;
  guidance: string[];
  ownerMessage: string;
  finderMessage: string;
  status: HandoffStatus;
  confirmedByStaffName?: string | null;
  handedOverAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AgentName = "orchestrator" | "vision" | "matcher" | "verifier" | "handoff";

export interface AgentEvent {
  id: string;
  itemId: string;
  matchId?: string | null;
  agent: AgentName;
  action: string;
  rationale: string;
  mode: "gemini" | "deterministic";
  createdAt: string;
}

export interface SignupProfileDetails {
  campusAffiliation: "Student" | "Faculty / Researcher" | "Campus Staff" | "Visitor";
  department?: string;
  campusIdLast4?: string;
  preferredZoneId?: string;
  notifyMatchAlerts: boolean;
  notifyHandoffUpdates: boolean;
  createdAt?: string;
}

export interface DemoActor {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  label: string;
  isDemo: true;
}

export interface VisionAnalysisResult {
  configured: boolean;
  mode: "gemini" | "not_configured";
  model?: string;
  category?: ItemCategory;
  titleSuggestion?: string;
  descriptionSuggestion?: string;
  attributes?: ItemAttributes;
  containsSensitiveId?: boolean;
  privacyNotice?: string;
  message?: string;
}
