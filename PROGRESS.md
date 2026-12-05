# PROGRESS (workspace root): one log for hms-api + hms-web; the agent updates it every session

Step statuses live in docs/build-plan/steps.json (node scripts/plan.mjs). This file holds what the statuses can't:
what was delivered, endpoints ready for the web app, decisions, open questions and notes for the next session.

## Now
- Current step: none (A01 done 06-12-2026)
- Next ready: W01 (hms-web base: React, Tailwind, shadcn, en/hi) in plan order; A02 (API core libraries) is also ready
- Blocked: none

## Done log (newest first)
| Date | Step | Repo | What was delivered | Commit |
|------|------|------|--------------------|--------|
| 06-12-2026 | A01 | hms-api | TypeScript ESM Express 5 app on Neon: Prisma 7.10.1 + Neon adapter (pooled DATABASE_URL; CLI on DIRECT_URL via prisma.config.ts), empty init migration on dev, Zod env check, GET /api/v1/health with SELECT 1, Vitest + Supertest on the test branch with a branch guard (7 tests), ESLint/Prettier, tsup build, CLAUDE.md, README, docs/decisions.md. Neon branches dev + test created. | 2554271..a371342 (local, not pushed) |
| 06-12-2026 | S00 | workspace | Cloned hms-api and hms-web (both empty, `main`); BUILD_PLAN.md generated from "HMS Solo Build.html" (56 steps + 7 session prompts); pnpm 12.26.0 installed; root `pnpm install` (concurrently 9.2.5, lockfile, packageManager pinned); root git init with origin hms-workspace | 65f04ef (pushed) |

## API ready for web (endpoints finished, tested and in openapi.json)
| Endpoint | Purpose | Since step | Used by web step |
|----------|---------|------------|------------------|
| GET /api/v1/health | liveness + database check: `{status:"ok", time, db:"ok"}`, 503 `{status:"error", db:"down"}` if Neon is unreachable | A01 | W01 (optional: show API status on the placeholder page) |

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

## Open questions (spec or client)
| # | Step | Question | Status |
|---|------|----------|--------|
| 1 | S00 | BUILD_PLAN.md was generated from the tracker page "HMS Solo Build.html", not the Project doc claude/hms-solo-build-prompts.md. Replace it with the Project doc if they differ. | open |
| 2 | S00 | docs/specs/M01..M12 are still placeholders (S00 text says to add all spec text). Needed from A05 (M01) and A06 (M02). | open (not blocking until A05) |

## Notes for the next session
- W01 (`go W01`): prompt from PLATFORM_FIRST.md; hms-web is still empty. The web dev server runs on 5173, which is
  already in hms-api's CORS_ORIGIN. After W01, `pnpm dev` at the workspace root starts both apps.
- A02 (`go A02`): its tests will reset the Neon test branch again. Either the developer runs `pnpm -C hms-api test`, or
  the agent asks for consent before each run.
- hms-api: 5 local commits (2554271..a371342), not pushed; GitHub shows origin/main as "gone" until the first push.
  The workspace repo is pushed (65f04ef) apart from this close-out commit.
- `neon init` installed the Neon plugin for Claude Code (user scope); restart Claude Code to load it. hms-api/.neon and
  .env.local point to the dev branch (both git-ignored).
- Pace is still the 40 h/week default; set the real one with `node scripts/plan.mjs config hours <n>`.
- Reminders R02 (demo contacts) and R03 (the client's paper forms) are still due.
