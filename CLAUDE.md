# HMS workspace: read this first

This folder holds separate git repositories that together make one product:
- hms-api/     Backend (Express 5 + Prisma + PostgreSQL). Its own rules: hms-api/CLAUDE.md
- hms-web/     Frontend staff app (React + Vite). Its own rules: hms-web/CLAUDE.md
- hms-site/    (Phase 7) Public website + patient portal (Next.js)
- hms-gateway/ (Phase 4) On-site service at the hospital: lab analyzers (HL7 / ASTM) and PACS (Orthanc) bridge
- docs/specs/  Module specs M01..M12: the source of truth for behaviour
- PROGRESS.md  The session log for the whole product

## Working rules across the repos
1. Before changing a repo, read that repo's CLAUDE.md and follow it.
2. Every step prompt names its repo (API, WEB or both). Change only the repo(s) the step names.
   You may READ the other repo to check request / response shapes, error codes or how a screen uses an endpoint.
   If a WEB step finds an API bug or a missing field: stop and tell me; fix it in hms-api only after my "go",
   with a test, as its own commit in hms-api.
3. Git: each repo commits separately. Run git with -C hms-api / -C hms-web (or cd into the repo).
   Never put one repo's files into the other. The workspace root is its own small git repo that ignores
   hms-api/, hms-web/, hms-site/ and hms-gateway/.
4. The API is the source of truth for data shapes. hms-web gets types only from the generated client
   (pnpm -C hms-web api:gen reads http://localhost:4000/api/v1/openapi.json). Never copy backend files into the
   frontend, never import across repos, no shared package between repos.
5. Platform first, no Docker: the database is Neon (branch dev for work, branch test for tests). Run locally with
   pnpm dev at the workspace root: it starts both (API on 4000, web on 5173). CI, deploy, Sentry, R2 and backups
   arrive in step D01 (end of Phase 1); do not add them earlier.
6. Before saying "done": lint, typecheck and test (plus build for web) in every repo the step changed.
7. End of session: update the root PROGRESS.md (Done log with repo, "API ready for web", open questions).

## Build plan (source of truth for what to do)
- docs/build-plan/steps.json: all 56 steps (id, phase, repo, deps, estimate, status, dates, history).
  Change it ONLY through scripts/plan.mjs, never by hand.
- docs/build-plan/BUILD_PLAN.md: every step prompt and the session prompts (resume, close-out, handoff, repo CLAUDE.md texts).
- docs/build-plan/PLATFORM_FIRST.md: newer versions of A01, W01, A02, G1, D01, the handoff prompt and the hms-api CLAUDE.md
  (no Docker). plan.mjs show / prompt always gives the newer version; never use the BUILD_PLAN.md text for those.
- docs/build-plan/CHECKS.md: what "done" means for a session, a step, a module and a phase.
- node scripts/plan.mjs             progress, ahead / behind, ready steps, reminders.
  node scripts/plan.mjs show <ID>   a step's details and prompt.
  node scripts/plan.mjs set <ID> <todo|doing|done|blocked> "note"   (refuses doing / done while dependencies are open)
  node scripts/plan.mjs check       consistency check; run it after every set.
- Mark a step done only when every acceptance point is met. Never edit prompts or estimates; propose changes instead.

## Shortcuts I will type
- "resume": run node scripts/plan.mjs prompt resume and do exactly what it says.
- "go <ID>": run node scripts/plan.mjs show <ID>, then node scripts/plan.mjs set <ID> doing (stop if it refuses),
  give me your plan first, then wait for my "ok".
- "handoff <API-ID>": run node scripts/plan.mjs prompt handoff and do it for that API step.
- "close-out": run node scripts/plan.mjs prompt close and do exactly what it says; finish with node scripts/plan.mjs check.
- "week": run node scripts/plan.mjs week and summarise it for me in 5 lines (done, ahead/behind, forecast, risks, next week).
- "where": run node scripts/plan.mjs and tell me in 3 lines where we are.

## Do not
Move code between repos, create cross-repo imports or shared packages, or change the other repo's config without asking.
Edit docs/build-plan/steps.json by hand.
