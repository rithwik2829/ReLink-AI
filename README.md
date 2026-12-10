# ReLink AI — AI-Assisted Campus Lost & Found

ReLink AI is a private-first, multi-agent Lost & Found web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Supabase (Postgres + pgvector, Auth, Storage)**, and **Google Gemini (`@google/genai`)**.

It connects lost reports with found submissions using explainable scoring, protects finder-only details server-side, verifies ownership via targeted challenges with attempt limits and cooldowns, and guides both parties to safe daytime handoffs at staffed campus desks.

---

## Quick Start (Local Demo Mode — Zero Credentials Required)

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Create environment file (optional for Local Demo Mode)**
   ```bash
   cp .env.example .env.local
   ```
3. **Run the development server**
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

When Supabase and Gemini credentials are omitted, ReLink AI runs in **Local Demo Mode**:
- Uses a clearly labelled local file-backed demo store (`.findr-demo-data.json`) with seeded **Demo** cases.
- Displays an **"AI not configured"** state in photo analysis and runs deterministic matching & server-side verification without fabricating AI responses.
- Includes a top-bar **Demo Identity Switcher** (`Owner/Claimant`, `Finder`, `Staff Desk`) and **Reset Demo** button.

---

## Hosted Setup (Supabase + Gemini)

1. **Supabase**:
   - Create a Supabase project and run [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql) in the SQL Editor (enables `pgvector`, creates tables, RLS policies, and vector RPC).
   - Optionally run [`supabase/seed.sql`](supabase/seed.sql) for clearly labelled `Demo` items.
   - Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`.
   - `item_secrets` and `audit_logs` have **no client `SELECT` RLS policies** and are accessed exclusively from server route handlers.

2. **Google Gemini API**:
   - Add `GEMINI_API_KEY` to `.env.local`.
   - Models are configurable via `GEMINI_VISION_MODEL` (default `gemini-4-hydrogen`), `GEMINI_REASONING_MODEL` (default `gemini-4-hydrogen`), and `GEMINI_EMBEDDING_MODEL` (default `gemini-embedding-2`).

3. **Vercel Deployment**:
   - `vercel.json` is included. Set the same environment variables in Vercel Project Settings (`SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` as Server/Encrypted variables).

---

## Architecture & Multi-Agent Design

- **Orchestrator** (`src/lib/agents/orchestrator.ts`): Coordinates report ingestion -> matching -> verification -> handoff transitions and appends an immutable **Agent Activity Timeline** (`agent_events`).
- **Vision Agent** (`src/lib/ai/gemini.ts`): Extracts structured visual traits (`category`, `color`, `brand`, `material`, `distinguishingMarks`, `visibleText`) from compressed photos and enforces an **ID Privacy Shield** (`containsSensitiveId` + regex redaction so personal ID numbers/names are excluded).
- **Matcher Agent** (`src/lib/matching/scorer.ts`): Scores candidate pairs across:
  - Text & trait similarity (`45%` deterministic, or blended `25%` + `35%` Gemini multimodal embedding similarity when configured)
  - Category alignment (`25%` / `15%`)
  - Campus zone & map coordinate proximity (`15%`)
  - Time plausibility (`15%` / `10%`) — strictly rejects pairs where a lost report is dated in the future or after the found timestamp
- **Verifier Agent** (`src/lib/agents/verifier.ts`): Reads `item_secrets` strictly server-side, generates 3 non-leaking questions (enforced via `questionLeaksSecret` check), grades claimant answers, and enforces a **3-attempt limit** + **15-minute cooldown**.
- **Handoff Agent** (`src/lib/agents/handoff.ts`): Recommends the nearest staffed campus desk with daytime operating hours, generates a one-time `FND-XXXX` pickup code and party instructions, and tracks `reported -> matched -> verifying -> verified -> handed_over -> closed`.

---

## 3-Minute Hackathon Demo Script

1. **0:00 — Recovery Hub (`/`)**: Point out the **Local Demo Mode** banner, pre-seeded **Demo** cases, and click into `/status` briefly to show live honest configuration diagnostics.
2. **0:35 — Report Lost (`/report/lost`)**: Report a lost *Navy Patagonia Sling Bag* near *Engineering Quad* (2 hours ago) with optional client-compressed photo.
3. **1:10 — Report Found (`/report/found`)**: Switch Demo Identity to **Finder**. Report a matching *Navy Blue Patagonia Sling Backpack* at *Science Library Café* (15 minutes ago) and enter a sealed private detail (*"Blue titanium mechanical pencil inside zip sleeve"*). Submit and verify on the Case Detail page that the secret is **never shown** in the browser (`Finder-Only Verification Detail Sealed`).
4. **1:50 — Match Breakdown & Private Verification (`/matches/[id]`)**: Switch back to **Owner / Claimant**. Click **Open Match**, walk through the 4-signal **Transparent Match Breakdown**, start the **Verification Challenge**, and submit a wrong guess first (1/3 attempts used, zero secret leaked), then submit the true secret to unlock **Safe Desk Handoff** with a one-time `FND-XXXX` pickup code.
5. **2:35 — Agent Timeline & Staff Desk (`/staff`)**: Show the full **Agent Activity Timeline** (`Orchestrator -> Matcher -> Verifier -> Handoff`), mark **Handed Over**, and switch to **Demo Staff** on `/staff` to view open cases, match rate metrics, and campus zone counts.

---

## Testing & Tooling

- **Lint**: `npm run lint`
- **Type-check**: `npm run typecheck`
- **Unit & Integration Tests (Vitest)**: `npm test`
- **Browser E2E Test (Playwright)**: `npm run test:e2e`
- **Postman Collection**: `postman/findr.postman_collection.json` and `postman/findr.postman_environment.json`
- **CI Workflow**: `.github/workflows/ci.yml`
- **Tool Availability Log**: `docs/tool-usage.md`

---

## Known Limitations & Deferred Scope

- Production email delivery (Resend/SMTP) and Web Push are deferred in favor of reliable in-app case state and timelines.
- When `GEMINI_API_KEY` is absent, image analysis shows **AI not configured** and matching/verification operate via deterministic scoring without fabricated AI outputs.
- Without Supabase credentials, data persists in `.findr-demo-data.json` locally and is explicitly labelled **Local Demo Mode**.
