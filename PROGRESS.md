# PROGRESS (workspace root): one log for hms-api + hms-web; the agent updates it every session

Step statuses live in docs/build-plan/steps.json (node scripts/plan.mjs). This file holds what the statuses can't:
what was delivered, endpoints ready for the web app, decisions, open questions and notes for the next session.

## Now
- Current step: none (A02 done 06-12-2026)
- Next ready: A03 (auth: login, refresh, lockout, roles, permissions, user admin API)
- Blocked: none

## Done log (newest first)
| Date | Step | Repo | What was delivered | Commit |
|------|------|------|--------------------|--------|
| 06-12-2026 | A02 | hms-api | Core libraries with tests (92 tests): RFC 7807 errors + errorHandler, requestId, pino redaction, validate(), ids (uuidv7), money (paise, half-up rounding, Indian words), time (IST, financial year), core tables (audit append-only via trigger, idempotency keys, settings, number sequences, notify messages), audit/settings libs, idempotency middleware, gapless numbering (200-call race passes), jobs/notify/storage interfaces with local implementations and signed file links, OpenAPI registry + /openapi.json + dev-only Swagger UI | 8dcef79..d4f16e9 (local, not pushed) |
| 06-12-2026 | W01 | hms-web | Vite 8 + React 19 + strict TS; Tailwind 4 + shadcn/ui (radix, vega; 19 components, `field` instead of `form`) with HMS domain colours; React Router 7, TanStack Query, Zustand, RHF + Zod, react-i18next (en/hi), axios instance + orval config; placeholder page with app name, en/hi toggle, API status; Vitest + RTL (6 tests), Playwright smoke | ff19c15..f813200 (pushed) |
| 06-12-2026 | W01 | workspace | `pnpm dev` now uses scripts/dev.mjs (stdin closed, [api]/[web] prefixes, Ctrl+C stops both) instead of concurrently, which never started the API on Windows | cea5dde (pushed) |
| 06-12-2026 | A01 | hms-api | TypeScript ESM Express 5 app on Neon: Prisma 7.10.1 + Neon adapter (pooled DATABASE_URL; CLI on DIRECT_URL via prisma.config.ts), empty init migration on dev, Zod env check, GET /api/v1/health with SELECT 1, Vitest + Supertest on the test branch with a branch guard (7 tests), ESLint/Prettier, tsup build, CLAUDE.md, README, docs/decisions.md. Neon branches dev + test created. | 2554271..a371342 (pushed) |
| 06-12-2026 | S00 | workspace | Cloned hms-api and hms-web (both empty, `main`); BUILD_PLAN.md generated from "HMS Solo Build.html" (56 steps + 7 session prompts); pnpm 12.26.0 installed; root `pnpm install` (concurrently 9.2.5, lockfile, packageManager pinned); root git init with origin hms-workspace | 65f04ef (pushed) |

## API ready for web (endpoints finished, tested and in openapi.json)
| Endpoint | Purpose | Since step | Used by web step |
|----------|---------|------------|------------------|
| GET /api/v1/openapi.json | OpenAPI 3.0.3 spec (server `/api/v1`, paths relative); source for `pnpm -C hms-web api:gen` | A02 | all (orval) |
| GET /api/v1/files/{key}?expires&sig | download a stored file through a signed, expiring link handed out by the API (not in openapi.json) | A02 | later (reports, PDFs) |
| GET /api/v1/health | liveness + database check: `{status:"ok", time, db:"ok"}`, 503 `{status:"error", db:"down"}` if Neon is unreachable | A01 | W01 (API status badge on the placeholder page) |

## Decisions (one line each)
- One deployment per hospital (not multi-tenant); 1 developer + Claude Code; all 12 modules before go-live.
- Platform first (05-12-2026): no Docker; Neon branches dev + test; CI, deploy, Sentry, R2, backups move to D01 after Phase 1.
- Repo folders are hms-api/ and hms-web/ (hyphens) even though the GitHub repos are hms_api / hms_web (06-12-2026).
- pnpm installed with `npm i -g pnpm` (corepack enable needs admin on this machine); root pins pnpm@12.26.0 (06-12-2026).
- Pushing to GitHub is deferred; commit locally only until the developer says to push (06-12-2026).
- Neon project long-paper-81570177 (ap-southeast-1): branches dev and test created by the agent without expiry; production (default) untouched until D01 (06-12-2026).
- hms-api pins Prisma 7.10.1 (npm `latest` for the CLI is an 8.0 RC); major upgrade is a separate decision (06-12-2026).
- Prisma 7 blocks `migrate reset` when an AI agent runs it; the consent variable is never stored in the repo. Agent-run `pnpm test` needs the developer's consent each time, or the developer runs it (06-12-2026).
- Details of the A01 choices live in hms-api/docs/decisions.md.
- Root `pnpm dev` = scripts/dev.mjs, not concurrently: on Windows tsx watch waits on concurrently's open stdin pipe and the API never starts (06-12-2026).
- hms-web pins react-router 7 (npm latest is 8) and jsdom 29 (30+ needs Node 22.22; this machine has 22.20) (06-12-2026).
- shadcn/ui: radix base, vega preset (Inter font, `cn`, tw-animate-css come with it); forms use shadcn `field` + RHF Controller because `form` is deprecated and empty in the registry (06-12-2026).
- hms-web is light-theme only: next-themes removed, the toaster is fixed to light (06-12-2026).
- A02: swagger-ui-express added (approved, dev only); @scarf/scarf install analytics denied (06-12-2026).
- Money rounding rule: half away from zero to whole paise, once, BigInt maths (lib/money.ts percentage) (06-12-2026).
- Numbering keeps SELECT … FOR UPDATE; the 200-call race takes ~2 min over the network, limit 5 min (developer chose this over UPDATE … RETURNING) (06-12-2026).
- PrismaClient waits up to 10 s to start a transaction (Prisma default 2 s failed once on a fresh Neon connection) (06-12-2026).
- Agent-run tests: the safety classifier blocks a standing consent for Prisma's reset; the developer approves each run (or runs `pnpm -C hms-api test` themself) (06-12-2026).
- Details of the A02 choices live in hms-api/docs/decisions.md.

## Open questions (spec or client)
| # | Step | Question | Status |
|---|------|----------|--------|
| 1 | S00 | BUILD_PLAN.md was generated from the tracker page "HMS Solo Build.html", not the Project doc claude/hms-solo-build-prompts.md. Replace it with the Project doc if they differ. | open |
| 2 | S00 | docs/specs/M01..M12 are still placeholders (S00 text says to add all spec text). Needed from A05 (M01) and A06 (M02). | open (not blocking until A05) |

## Notes for the next session
- A03 (`go A03`): prompt from BUILD_PLAN.md; follow the "Auth (own JWT)" section of hms-api/CLAUDE.md. It needs
  jose, argon2 and express-rate-limit (all in the stack list). Set `req.user = { id, roles }` in the auth middleware:
  idempotency keys and auditMeta() already read it (until then they use "anonymous" / null).
- Every hms-api test run resets the Neon test branch; the agent must ask before each run (or the developer runs it).
  A full run takes ~2 min, mostly the 200-call numbering race.
- hms-web follow-ups for W02: (1) orval.config.ts `clean` deletes the committed src/api/generated/README.md; move the
  README out of that folder or change `clean`; (2) replace the direct axios call in
  src/features/home/components/ApiStatus.tsx with the generated `useGetHealth` hook (`pnpm api:gen` works now).
- Not pushed yet: hms-api (10 commits 8dcef79..d4f16e9) and the workspace close-out commit.
- hms-web build: one 541 kB chunk (175 kB gzip) triggers Vite's size warning; add route-level code splitting when module
  screens arrive. Inter has no Devanagari glyphs, so Hindi uses the system font; consider Noto Sans Devanagari later.
- Jobs run in-process with setImmediate: not safe on serverless; revisit in D01.
- Pace is still the 40 h/week default; set the real one with `node scripts/plan.mjs config hours <n>`.
- Reminders R02 (demo contacts) and R03 (the client's paper forms) are still due.
