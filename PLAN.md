# ReLink AI — Product & Engineering Plan

> AI-assisted Lost & Found platform for campuses, public spaces, and large events.

---

## 1. Target Users & Main Demo Journey

### Target Users & Roles
| Role | Description | Capabilities |
|---|---|---|
| **Reporter / Claimant (`user`)** | Student, attendee, or campus visitor | Reports lost or found items with photo upload, reviews suggested matches & score breakdowns, answers private ownership-verification questions, coordinates safe desk handoff. |
| **Finder (`user`)** | Person who found an item | Submits found item report with a **server-only private detail** ("only the owner would know") that is never exposed to claimants or browsers; receives handoff instructions once verified. |
| **Desk Staff (`staff`)** | Campus Lost & Found desk operator | Reviews open cases, inspects the Agent Activity timeline, triggers/overrides match or verification states if needed, confirms physical ID-checked handover. |
| **Admin (`admin`)** | Platform / event administrator | Manages campus zones, staffed pickup desks, retention policies, and system configuration status. |

### Main End-to-End Demo Journey
1. **Report Lost**: A user reports a lost item (e.g., *Matte Black Sony WH-1000XM5 Headphones* lost near *Engineering Quad*) with category, description, campus zone, date/time, and optional photo.
2. **Report Found**: Another user reports a found item (*Black Over-Ear Headphones in Hard Case*) with photo, zone (*Science Library Café*, nearby), timestamp *after* the lost time, and a private finder-only secret (*"Two yellow guitar picks and a scratched sticker inside the zipper pocket"*).
3. **Match & Explain**: ReLink AI's Matcher Agent runs deterministic + optional Gemini embedding scoring, surfaces the candidate match, and renders a transparent 4-part score breakdown (`Description/Attributes`, `Category`, `Location Proximity`, `Time Plausibility`).
4. **Private Verification**: The claimant opens the match, sees 3–4 ownership questions derived from the item & finder-only secret (never leaking the secret itself), and submits answers. The server checks answers, enforces a **3-attempt limit + 15-minute cooldown**, and updates status to `verified` on pass.
5. **Safe Handoff & Completion**: The Handoff Agent proposes a **staffed public desk during daytime hours** with ID-check guidance, generates tailored party messages + a one-time pickup code, and transitions the case through `handed_over` -> `closed` while recording every step on the visible **Agent Activity Timeline**.

---

## 2. MVP Scope vs. Deferred Features

### MVP Scope (In Scope)
- **Next.js App Router** responsive UI (mobile-first reporting, desktop triage, light/dark mode, accessible keyboard & screen-reader support).
- **Home / Discovery Hub**: Recent lost & found reports, suggested matches, search & status filters, clear **Demo** labels.
- **Report Lost & Report Found Forms**: Client-side canvas image compression, Zod validation, campus zone picker + interactive campus pin map, date/time, and server-only private detail for found items.
- **Deterministic Matching Engine (Always Available)**: Multi-signal scoring (`text/attribute similarity`, `category`, `location proximity`, `time plausibility` enforcing `found_at >= lost_at`).
- **Gemini AI Integration (When `GEMINI_API_KEY` is configured)**:
  - Vision Agent extracts structured traits (`category`, `color`, `brand`, `material`, `distinguishing_marks`, `visible_text`) and **ignores/redacts ID-card personal information**.
  - Multimodal Embeddings (`gemini-embedding-2`) enrich matching similarity.
  - Verifier & Handoff Agents refine questions, answer judgment, and safe handoff notes.
  - When `GEMINI_API_KEY` is absent, UI shows a clear **"AI not configured"** state and never fabricates AI output.
- **Server-Checked Ownership Verification**: Private `item_secrets` isolation, max attempts (`3`) + cooldown (`15m`), score threshold (`>= 0.75`), zero secret leakage in responses/logs/notifications.
- **Status Lifecycle**: `reported -> matched -> verifying -> verified -> handed_over -> closed`.
- **Visible Agent Activity Timeline**: Chronological audit trail per case showing which agent acted, why, and key non-sensitive signals.
- **Staff View**: Open cases queue, basic operational metrics (open cases, match rate, verified/returned counts), and manual status/handoff controls.
- **Dual Storage Backend**:
  - **Supabase Mode** (Postgres + `pgvector`, Auth magic link, Storage, Realtime) when credentials are configured, with SQL migrations, RLS policies, and `Demo` seed data.
  - **Local Demo Mode** (clearly labelled server-side JSON demo store) when Supabase credentials are absent, so the full demo journey runs immediately out of the box without misrepresenting local storage as Supabase.

### Deferred Features (Post-MVP)
- Production transactional email delivery (Resend/SMTP) & browser Web Push notifications (deferred to keep core recovery flow reliable; schema & config placeholders documented).
- Interactive spatial campus heatmap overlay & multi-campus tenancy.
- Automated repeat-offender ML fraud scoring & CAPTCHA/bot challenges.
- External university SSO (SAML / OIDC).

---

## 3. Architecture Diagram

```mermaid
flowchart TD
    Browser["Next.js App Router UI\n(Mobile-First Forms, Match Breakdown, Timeline, Staff View)"]
    Browser -->|"Client-compressed Photo + Validated Payload"| API["Next.js Route Handlers\n(Zod Validation + Server Auth + Rate Limiter)"]

    subgraph ServerBoundary["Server-Side Trust Boundary"]
        API --> Orch["Case Orchestrator"]
        Orch --> Vision["Vision Agent\n(Gemini Multimodal + ID PII Shield)"]
        Orch --> Matcher["Matcher Agent\n(Deterministic Scorer + Optional pgvector/Embeddings)"]
        Orch --> Verifier["Verifier Agent\n(Question Gen + Attempt/Cooldown Guard)"]
        Orch --> Handoff["Handoff Agent\n(Staffed Desk Guidance + Status Transitions)"]
        Orch --> Repo["Repository Adapter"]
    end

    Vision -.->|"If GEMINI_API_KEY set"| Gemini["Google Gemini API\n(@google/genai)"]
    Matcher -.->|"If GEMINI_API_KEY set"| Gemini
    Verifier -.->|"If GEMINI_API_KEY set"| Gemini

    Repo -->|"If Supabase configured"| Supa["Supabase\n(Postgres + pgvector, Auth, Storage, Realtime)"]
    Repo -->|"If Supabase unconfigured\n(Clearly labelled Demo Mode)"| LocalStore["Local Demo Store\n(.findr-demo-data.json)"]
```

---

## 4. Data Model

- **`profiles`**: `id`, `email`, `display_name`, `role ('user' | 'staff' | 'admin')`, `is_demo`, `created_at`
- **`campus_zones`**: `id`, `name`, `building`, `map_x`, `map_y`, `is_staffed_desk`, `desk_hours`, `is_demo`
- **`items`**: `id`, `reporter_id`, `reporter_name`, `type ('lost' | 'found')`, `status ('reported' | 'matched' | 'verifying' | 'verified' | 'handed_over' | 'closed')`, `title`, `category`, `description`, `attributes (jsonb)`, `photo_url`, `zone_id`, `pin_x`, `pin_y`, `occurred_at`, `embedding (vector(768))`, `contains_id_redaction`, `is_demo`, `created_at`
- **`item_secrets`** *(Server-only; zero client `SELECT` RLS)*: `item_id (PK FK items)`, `secret_detail`, `created_at`
- **`matches`**: `id`, `lost_item_id`, `found_item_id`, `total_score`, `score_breakdown (jsonb)`, `explanation`, `status ('pending' | 'verifying' | 'verified' | 'rejected' | 'handed_over' | 'closed')`, `is_demo`, `created_at`
- **`verification_challenges`**: `id`, `match_id`, `claimant_id`, `questions (jsonb)`, `attempts_used`, `max_attempts`, `cooldown_until`, `last_score`, `last_feedback`, `status ('pending' | 'passed' | 'failed' | 'locked')`, `updated_at`
- **`handoffs`**: `id`, `match_id`, `desk_zone_id`, `proposed_window`, `pickup_code`, `guidance`, `owner_message`, `finder_message`, `status ('proposed' | 'scheduled' | 'handed_over' | 'closed')`, `handed_over_at`, `closed_at`
- **`agent_events`**: `id`, `item_id`, `match_id`, `agent ('orchestrator' | 'vision' | 'matcher' | 'verifier' | 'handoff')`, `action`, `rationale`, `mode ('gemini' | 'deterministic')`, `created_at`

---

## 5. Agent Responsibilities

1. **Orchestrator**: Coordinates report ingestion -> matching -> verification -> handoff transitions and logs each action to `agent_events` without logging secrets.
2. **Vision Agent**: When Gemini is configured, extracts visual traits (`category`, `color`, `brand`, `material`, `distinguishingMarks`, `visibleText`) from an uploaded photo while explicitly refusing/redacting personal fields from ID cards (`containsSensitiveId`). When Gemini is unavailable, returns an explicit `AI_NOT_CONFIGURED` status so users complete fields manually.
3. **Matcher Agent**: Runs on every new lost or found report. Enforces strict time plausibility (`found.occurredAt >= lost.occurredAt` within a small 5-minute clock-skew guard; a found item cannot match a lost report dated in the future relative to the found report). Computes a transparent weighted score (`text/attributes`, `category`, `location`, `time`, optionally blended with `gemini-embedding-2` cosine similarity when available).
4. **Verifier Agent**: Reads `item_secrets` strictly server-side, generates 3–4 non-leaking questions (verifies no secret token appears in question text), grades claimant responses, enforces `max_attempts = 3` and `15-minute` cooldown, and unlocks handoff only when score `>= VERIFIER_PASS_THRESHOLD`.
5. **Handoff Agent**: Recommends the nearest staffed campus desk with daytime operating hours and ID-check instructions, issues a pickup confirmation code, and advances status to `handed_over` and `closed`.

---

## 6. Privacy & Security Risks and Mitigations

| Risk | Mitigation |
|---|---|
| **Leaking finder-only secrets to claimant** | `item_secrets` stored in separate table with zero browser `SELECT` RLS; public item DTOs strip secret fields; Verifier question generator rejects/sanitizes any question containing secret tokens. |
| **ID card / document PII exposure** | Vision prompt instructs Gemini to ignore/redact names, student ID numbers, DOBs, addresses, and barcodes (`contains_id_redaction` flag); UI warns users not to upload exposed IDs. |
| **Client spoofing roles, scores, or verification** | All scoring, verification judging, attempt counters, cooldowns, and role checks execute in Next.js server route handlers; client-supplied scores or role headers are ignored in production mode. |
| **Brute-force ownership guessing** | Server-side attempt limit (`3`), `15-minute` cooldown (`cooldown_until`), and IP/user rate limiting on verification endpoints. |
| **Misleading AI / backend states** | Missing `GEMINI_API_KEY` shows **"AI not configured"**; missing Supabase env vars activate a clearly labelled **Local Demo Mode** banner rather than pretending production storage. |

---

## 7. Tool Assumptions & Availability

Tool availability in this workspace environment will be tracked honestly in `docs/tool-usage.md`:
- **Available / Used**: Next.js / TypeScript / Tailwind / Node.js, Playwright (local devDependency + Chromium), GitHub Actions workflow, Postman collection artifact, Supabase SQL/client code (plus Vercel config artifact).
- **Unavailable in this workspace**: Float, Google Stitch, Figma AI, Lovable, v0, Framer AI, Cursor, Claude Code, live hosted Supabase project credentials, live Vercel deployment credentials (unless supplied in `.env.local` / CLI). All unavailable external tools will be marked **Not available** in `docs/tool-usage.md`.
