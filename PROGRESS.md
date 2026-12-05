# PROGRESS (workspace root): one log for hms-api + hms-web; the agent updates it every session

Step statuses live in docs/build-plan/steps.json (node scripts/plan.mjs). This file holds what the statuses can't:
what was delivered, endpoints ready for the web app, decisions, open questions and notes for the next session.

## Now
- Current step: none (S00 done 06-12-2026)
- Next ready: A01 (hms-api base on Neon); W01 is also ready, but the plan order is A01 first
- Blocked: none. A01 needs the 4 Neon connection strings (reminder R01)

## Done log (newest first)
| Date | Step | Repo | What was delivered | Commit |
|------|------|------|--------------------|--------|
| 06-12-2026 | S00 | workspace | Cloned hms-api and hms-web (both empty, `main`); BUILD_PLAN.md generated from "HMS Solo Build.html" (56 steps + 7 session prompts); pnpm 12.26.0 installed; root `pnpm install` (concurrently 9.2.5, lockfile, packageManager pinned); root git init with origin hms-workspace | first workspace commit (local, not pushed) |

## API ready for web (endpoints finished, tested and in openapi.json)
| Endpoint | Purpose | Since step | Used by web step |
|----------|---------|------------|------------------|

## Decisions (one line each)
- One deployment per hospital (not multi-tenant); 1 developer + Claude Code; all 12 modules before go-live.
- Platform first (05-12-2026): no Docker; Neon branches dev + test; CI, deploy, Sentry, R2, backups move to D01 after Phase 1.
- Repo folders are hms-api/ and hms-web/ (hyphens) even though the GitHub repos are hms_api / hms_web (06-12-2026).
- pnpm installed with `npm i -g pnpm` (corepack enable needs admin on this machine); root pins pnpm@12.26.0 (06-12-2026).
- Pushing to GitHub is deferred; commit locally only until the developer says to push (06-12-2026).

## Open questions (spec or client)
| # | Step | Question | Status |
|---|------|----------|--------|
| 1 | S00 | BUILD_PLAN.md was generated from the tracker page "HMS Solo Build.html", not the Project doc claude/hms-solo-build-prompts.md. Replace it with the Project doc if they differ. | open |
| 2 | S00 | docs/specs/M01..M12 are still placeholders (S00 text says to add all spec text). Needed from A05 (M01) and A06 (M02). | open (not blocking until A05) |

## Notes for the next session
- A01 (`go A01`): the prompt comes from PLATFORM_FIRST.md. Have the Neon `dev` and `test` connection strings ready
  (pooled with `-pooler` + direct, 4 in total); they go into hms-api/.env and .env.test and are never committed.
- hms-api and hms-web are empty with no commits; GitHub `origin/main` shows as "gone" until the first push. That is expected.
- Nothing is pushed yet (workspace, hms-api, hms-web). Push all three when the developer says so.
- Pace is still the 40 h/week default; set the real one with `node scripts/plan.mjs config hours <n>`.
- Reminders R01-R03 are due (Neon, demo contacts, the client's paper forms).
