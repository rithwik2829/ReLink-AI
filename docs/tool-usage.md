# Tool Usage & Availability Log

This file records the exact status of every design, development, testing, and deployment tool listed in the project specification.

| Tool | Status | Notes & Artifacts |
|---|---|---|
| **Float** | Not available | No Float integration or MCP server is connected in this environment. `PLAN.md` serves as the authoritative milestone and roadmap document. |
| **Google Stitch** | Not available | No Google Stitch tool/MCP is available in this environment. UI direction and responsive layouts were designed and implemented directly in Next.js + Tailwind CSS. |
| **Figma AI** | Not available | No Figma AI plugin or MCP is connected in this environment. Design tokens and components were authored directly in `src/app/globals.css` and `src/components/ui/`. |
| **Lovable** | Not available | No Lovable integration is connected in this environment. Core report-to-recovery flows were built directly in `src/`. |
| **v0** | Not available | No v0 tool is connected in this environment. Interface components were built directly using Tailwind CSS, Radix UI primitives, and Framer Motion. |
| **Framer AI** | Not available | No Framer AI tool is connected in this environment. Landing experience and motion transitions are implemented in Next.js App Router using `framer-motion`. |
| **Cursor** | Not available | Antigravity owns all repository edits, architecture, and verification. |
| **Claude Code** | Not available | Antigravity owns all repository edits, architecture, and verification. |
| **Supabase** | Used (Code & Migrations) / Optional at Runtime | Auth, Postgres + `pgvector`, Storage, and RLS migrations (`supabase/migrations/001_init.sql`) plus Demo seed (`supabase/seed.sql`) and server/browser client adapters (`src/lib/supabase/`) are implemented. Live hosted Supabase credentials are not configured in this workspace, so runtime verification exercises the clearly labelled Local Demo Mode fallback unless `.env.local` is populated. |
| **Playwright** | Used | Installed via `@playwright/test`; end-to-end browser tests in `tests/e2e/findr.spec.ts` run against the live local Next.js server. |
| **Postman** | Used (Artifact Created) | Exported a secret-free Postman v2.1 collection (`postman/findr.postman_collection.json`) and environment template (`postman/findr.postman_environment.json`) covering all implemented API routes. |
| **GitHub Actions** | Used (Workflow Created) | CI workflow added at `.github/workflows/ci.yml` running lint, type-check, unit/integration tests, and production build. |
| **Vercel** | Prepared (Not Deployed) | `vercel.json` and `.env.example` are prepared for Vercel deployment. Live Vercel CLI credentials are not connected in this environment, so live deployment was not executed. |
