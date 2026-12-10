import type { CampusZone, DemoActor, ItemCategory, ItemStatus } from "./types";

export const ITEM_CATEGORIES: { value: ItemCategory; label: string }[] = [
  { value: "electronics", label: "Electronics & Audio" },
  { value: "keys", label: "Keys & Fobs" },
  { value: "wallet_bag", label: "Wallets, Bags & Cases" },
  { value: "clothing", label: "Clothing & Outerwear" },
  { value: "accessories", label: "Bottles, Glasses & Accessories" },
  { value: "books_notes", label: "Books & Notebooks" },
  { value: "id_card", label: "Campus ID / Badge (PII Shielded)" },
  { value: "other", label: "Other Items" },
];

export const STATUS_LIFECYCLE: {
  value: ItemStatus;
  label: string;
  description: string;
}[] = [
  { value: "reported", label: "Reported", description: "Logged and queued for matching" },
  { value: "matched", label: "Matched", description: "Candidate match found with score breakdown" },
  { value: "verifying", label: "Verifying", description: "Ownership verification in progress" },
  { value: "verified", label: "Verified", description: "Ownership confirmed; ready for handoff" },
  { value: "handed_over", label: "Handed Over", description: "Physical return recorded at desk" },
  { value: "closed", label: "Closed", description: "Case resolved and archived" },
];

export const CAMPUS_ZONES: CampusZone[] = [
  {
    id: "zone-eng-quad",
    name: "Engineering Quad",
    building: "Turing Hall Courtyard",
    mapX: 28,
    mapY: 36,
    isStaffedDesk: false,
    isDemo: true,
  },
  {
    id: "zone-sci-library",
    name: "Science Library & Café",
    building: "Main Science Library Lobby",
    mapX: 44,
    mapY: 42,
    isStaffedDesk: true,
    deskHours: "Mon–Sat 08:30–19:00",
    isDemo: true,
  },
  {
    id: "zone-student-union",
    name: "Student Union Central Desk",
    building: "Union Atrium Ground Floor",
    mapX: 54,
    mapY: 56,
    isStaffedDesk: true,
    deskHours: "Daily 08:00–20:00",
    isDemo: true,
  },
  {
    id: "zone-auditorium",
    name: "Main Auditorium",
    building: "Centennial Hall West",
    mapX: 72,
    mapY: 34,
    isStaffedDesk: false,
    isDemo: true,
  },
  {
    id: "zone-athletics",
    name: "Athletics & Recreation",
    building: "North Pavilion Front Desk",
    mapX: 78,
    mapY: 68,
    isStaffedDesk: true,
    deskHours: "Mon–Sun 09:00–18:00",
    isDemo: true,
  },
  {
    id: "zone-transit-hub",
    name: "Campus Transit Stop",
    building: "South Shuttle Shelter",
    mapX: 24,
    mapY: 74,
    isStaffedDesk: false,
    isDemo: true,
  },
];

export const DEMO_ACTORS: DemoActor[] = [
  {
    id: "demo-user-alex",
    name: "Alex Rivera (Demo)",
    email: "alex.demo@campus.example",
    role: "user",
    label: "Demo User — Owner / Claimant",
    isDemo: true,
  },
  {
    id: "demo-user-sam",
    name: "Sam Chen (Demo)",
    email: "sam.demo@campus.example",
    role: "user",
    label: "Demo User — Finder",
    isDemo: true,
  },
  {
    id: "demo-staff-jordan",
    name: "Jordan Patel (Demo Staff)",
    email: "desk.demo@campus.example",
    role: "staff",
    label: "Demo Staff — Campus Desk",
    isDemo: true,
  },
];

export const SAFE_HANDOFF_GUIDANCE = [
  "Meet at a staffed campus Lost & Found desk during daytime hours (08:30–18:00).",
  "Bring a photo ID so desk staff can log the release without exposing personal home addresses.",
  "Present the one-time ReLink AI pickup code at the desk before collecting the item.",
  "Inspect the item at the counter and mark the handoff complete in ReLink AI.",
];
