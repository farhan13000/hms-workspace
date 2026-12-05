# Platform first: Phase 0 without Docker, CI or deployment

Decision (05-12-2026): build the software platform first and add infrastructure later.
Phase 0 needs only Node 22, pnpm, Git, Claude Code and a Neon database. No Docker anywhere.

What moved:
- Local Postgres in Docker → Neon branches: `dev` for daily work, `test` for automated tests (wiped by tests).
- GitHub Actions, Sentry, Cloudflare R2, Vercel deploy, nightly backups → step D01, which now comes at the end of
  Phase 1 (after W05), right before the first client demo on a live URL.
- G1 is now a "platform gate" checked on localhost.

How it works: `node scripts/plan.mjs show <ID>` and `prompt <name>` read BUILD_PLAN.md and then this file;
a section here replaces the section with the same ID or name in BUILD_PLAN.md. All other steps are unchanged.

## A01 · hms-api repo setup (platform first: Neon, no Docker, no CI)
```text
Step A01 · hms-api repo setup (platform first: no Docker, no CI yet).
Goal: a clean TypeScript Express project that runs locally against the Neon dev branch, with tests against the Neon test branch.

Do:
1. pnpm project: TypeScript strict ("strict": true, "noUncheckedIndexedAccess": true), ESM, tsx for dev, tsup for build.
   Scripts: dev, build, start, lint, typecheck, test, db:migrate, db:deploy, db:seed, db:studio; postinstall runs prisma generate.
2. ESLint (typescript-eslint) + Prettier + EditorConfig; .nvmrc = 22; .gitignore (ignore .env and .env.test, keep .env.example);
   .env.example listing every variable with a one-line comment.
3. Database = Neon, no Docker. One Neon project with two branches I have created:
   - dev:  daily work.  .env      → DATABASE_URL (pooled: host contains -pooler), DIRECT_URL (direct: no -pooler), DB_BRANCH=dev
   - test: tests only.  .env.test → the same variables for the test branch, DB_BRANCH=test
   The default branch main stays untouched until D01 (it becomes production). I paste the URLs; never commit them.
4. Prisma ORM 7 on PostgreSQL, set up as the current Neon + Prisma 7 guide says:
   - the connection URL lives in the Prisma config file that `prisma init` creates (keep only that one file; no url in
     schema.prisma) and points at DIRECT_URL, so migrations use the direct connection;
   - src/lib/prisma.ts creates one PrismaClient with the Neon driver adapter (@prisma/adapter-neon) on DATABASE_URL (pooled);
   - prisma, @prisma/client and @prisma/adapter-neon on the same major version. Seed command set in the Prisma config.
   First migration (an empty init is fine). If prisma migrate dev ever asks to reset the dev database: stop and ask me.
5. Express 5 skeleton: src/app.ts (helmet, cors with CORS_ORIGIN + credentials, express.json limit 1mb, cookie-parser,
   pino-http, GET /api/v1/health returning {status:"ok", time, db:"ok"} after a SELECT 1); src/server.ts (PORT, default 4000);
   api/index.ts exporting the app (Vercel uses it later, in D01); src/config/env.ts validating env with Zod at startup
   with a clear message naming any missing variable.
6. Vitest + Supertest: tests load .env.test; a global setup applies migrations to the test branch (prisma migrate reset --force)
   and REFUSES to run unless DB_BRANCH=test. One test for /health.
7. Files: hms-api/CLAUDE.md (text from: node scripts/plan.mjs prompt claude-api), docs/decisions.md (first entries: no Docker,
   Neon dev / test branches, Prisma 7 + Neon adapter), README with setup steps for Windows, macOS and Linux.
   (PROGRESS.md and docs/specs live in the workspace root; do not duplicate them here.)
Not in this step (they come in D01): GitHub Actions, Sentry, Cloudflare R2, Vercel, backups. No Docker files at all.

Acceptance:
- pnpm dev serves /api/v1/health with db "ok" from the Neon dev branch.
- pnpm lint, pnpm typecheck and pnpm test pass locally; tests touch only the test branch (the guard is tested).
- A fresh machine needs only: git clone, pnpm install, copy .env.example to .env and .env.test with my URLs.

Next: A02 (W01 can run alongside in hms-web).
```

## W01 · hms-web repo setup (platform first: no CI)
```text
Step W01 · hms-web repo setup (platform first: no CI or deploy yet).

Do:
1. Vite + React 19 + TypeScript strict with pnpm. Scripts: dev, build, preview, lint, typecheck, test, e2e, api:gen.
2. Tailwind CSS + shadcn/ui (light theme, 16px base, CSS variables for the domain colours in CLAUDE.md).
   Add: button, input, label, select, textarea, dialog, sheet, dropdown-menu, table, tabs, badge, card, form,
   sonner, skeleton, tooltip, popover, command, calendar.
3. React Router 7, TanStack Query (retry 1; no refetch on window focus for forms), Zustand, React Hook Form + Zod,
   react-i18next with en.json and hi.json, lucide-react.
4. Vite dev proxy: /api to http://localhost:4000, so the refresh cookie is same-origin in dev. (vercel.json comes in D01.)
5. orval config: input http://localhost:4000/api/v1/openapi.json, output src/api/generated, client react-query,
   using the axios instance from src/api/http.ts (a plain instance for now; the refresh logic comes in W02).
   api:gen starts working once A02 serves openapi.json.
6. ESLint + Prettier, Vitest + React Testing Library, Playwright with one smoke test.
7. Files: hms-web/CLAUDE.md (text from: node scripts/plan.mjs prompt claude-web), README with setup steps.
Not in this step (D01): GitHub Actions, Vercel, Sentry.

Acceptance:
- pnpm dev shows a placeholder page with the app name and an en / hi toggle.
- pnpm lint, typecheck, test and build pass locally.

Next: W02 (needs A03 for login).
```

## A02 · API core libraries (platform first)
```text
Step A02 · API core libraries (every module uses these; take care). No external services: everything works offline except Neon.

Do (src/lib and src/middleware, each with tests):
1. lib/prisma.ts: one PrismaClient per process with the Neon adapter (safe with dev hot reload).
2. lib/errors.ts: AppError(status, code, detail, errors?) + helpers (badRequest, notFound, conflict, forbidden).
   middleware/errorHandler.ts: RFC 7807 JSON; Zod errors become 422 with errors[] {path, message};
   unknown errors become 500 with code INTERNAL and are logged with the request id (Sentry is added in D01);
   no stack traces when NODE_ENV=production.
3. middleware/requestId.ts (X-Request-Id in and out, added to logs). lib/logger.ts: pino with redact for
   name, mobile, phone, aadhaar, password, token, authorization, cookie.
4. middleware/validate.ts: validate({body, query, params}) with Zod and typed req.
5. lib/ids.ts (uuidv7) · lib/money.ts (paise helpers: sum, percentage with round-half-up, amount in words,
   rupee string for PDFs; edge-case tests) · lib/time.ts (IST formatting, financial year of a date, April-March).
6. Prisma models: AuditLog (append-only), IdempotencyKey (key, userId, method, path, requestHash, status,
   responseBody, createdAt), Setting (key, value Json, updatedBy, updatedAt), NumberSequence (docType, fy, prefix,
   padding, nextValue). Migration.
7. lib/audit.ts: audit(tx, {actorId, action, entity, entityId, before, after, ip}).
8. middleware/idempotency.ts: for routes that opt in; same key + same body returns the stored response;
   same key + different body is 409 IDEMPOTENCY_KEY_REUSED; entries expire after 24 h.
9. lib/numbering.ts: next(tx, docType) returns e.g. "INV/2026-27/000123": gapless, row locked with
   SELECT ... FOR UPDATE inside the caller's transaction; new series on 1 April.
   Test (on the Neon test branch): 200 concurrent calls give 200 unique consecutive numbers.
10. lib/openapi.ts: zod-to-openapi registry; GET /api/v1/openapi.json; Swagger UI at /api/v1/docs in dev only.
11. Interfaces with simple local implementations, so later steps never change their callers:
    lib/jobs.ts enqueue(name, payload) (runs inline after the response for now),
    lib/notify.ts send({channel, to, template, data}) (writes to a notification table, no real SMS yet),
    lib/storage.ts put / get / signedUrl (a git-ignored local folder for now; Cloudflare R2 is plugged in at D01).

Acceptance:
- All tests green, including the numbering concurrency test.
- Error responses match RFC 7807; a test that logs a patient object shows no name or mobile in the output.
- Swagger UI at http://localhost:4000/api/v1/docs lists /health; pnpm -C hms-web api:gen runs.

Next: A03.
```

## G1 · Platform gate (v0.1.0)
```text
Step G1 · Platform gate (v0.1.0). Everything runs on localhost against Neon. Check with me item by item and fix gaps
before modules start:
1. Fresh start: a new clone of both repos + pnpm install + .env / .env.test from .env.example + pnpm -C hms-api db:deploy
   + pnpm -C hms-api db:seed + pnpm dev at the workspace root gives a working app on localhost.
2. pnpm check at the workspace root passes (lint, typecheck, test in both repos, build in hms-web).
3. Auth: login, refresh, logout, logout-all, lockout after 5 failures and permissions are tested;
   admin and receptionist see different menus.
4. Core libs: errors (RFC 7807), audit, idempotency, numbering (concurrency test), money and time helpers are tested;
   a log test shows no patient name or mobile.
5. Hospital set up from the UI only: profile, a department, a doctor, a service with GST; settings and numbering formats editable.
6. PROGRESS.md is current, open questions are listed, docs/decisions.md lists the platform decisions.
Output a short readiness report (pass / fail per item). When all pass, tag v0.1.0 in both repos and push the tags.
Deployment, CI, monitoring and backups are D01 (end of Phase 1), not part of this gate.
```

## D01 · Go online: deploy, CI, monitoring, backups
```text
Step D01 · Go online: CI, deploy, monitoring and backups. Comes after Phase 1 (W05), before the first client demo on a URL.
Until now everything ran locally against the Neon dev / test branches. This step adds the infrastructure in one go.

Do:
1. GitHub Actions in both repos on push and PR: install, lint, typecheck, test (+ build and the Playwright smoke test in hms-web).
   API tests use a Neon branch made for CI (URLs in GitHub secrets, DB_BRANCH=test); never the dev or the main branch.
   Branch protection on main: a failing check blocks the merge.
2. Neon: the main branch becomes production (region closest to India). Migrations run with prisma migrate deploy
   from GitHub Actions on main, not from the Vercel build.
3. hms-api on Vercel: function region matching Neon; env vars (DATABASE_URL, DIRECT_URL, DB_BRANCH=main, JWT secrets,
   CORS_ORIGIN, ADMIN_*, SENTRY_DSN, R2_*); /api/v1/health works. The code is already serverless-safe (A01 / A02 rules).
4. hms-web on Vercel: vercel.json with SPA fallback and a rewrite /api/(.*) to <API_URL>/api/$1 so the refresh cookie stays
   first-party; custom domain if available. Preview deployments for PRs use the Neon dev branch.
5. Sentry in both repos (release = git sha, PII scrubbing on); errorHandler sends unknown errors to Sentry.
6. lib/storage.ts: Cloudflare R2 adapter used when R2_* env is set; the local folder stays for dev.
7. Backup: GitHub Action every night at 02:00 IST: pg_dump of Neon main, gzip, upload to an R2 bucket (keep 30 days).
   docs/runbook-restore.md with exact commands; do one test restore into a new Neon branch and record the time taken.
8. docs/deploy.md: deploy, roll back (Vercel instant rollback; only additive migrations per release), rotate secrets.

Acceptance:
- CI green on main in both repos; a PR with a failing test cannot be merged.
- Production URL: login works; masters, patients and OPD screens load. A PR gets a preview URL.
- A backup file is in R2 and a restore was tested and timed.

Next: A07.
```

## API → Web handoff prompt
```text
API step <API-STEP-ID> is done; the next step is a WEB step.
1. If the API is not running: pnpm -C hms-api dev (Neon dev branch; no Docker). If a migration is pending, run
   pnpm -C hms-api db:migrate first.
2. Run pnpm -C hms-web api:gen and list the hooks and types that were added or changed.
3. Fix TypeScript errors in hms-web caused by changed types (no other behaviour changes).
4. From PROGRESS.md "API ready for web", list the endpoints the next WEB step will use. Read their routes and
   schemas in hms-api to confirm request / response shapes and error codes the screens must handle.
Then wait for "go <WEB-STEP-ID>".
```

## CLAUDE.md for hms-api
```text
# HMS API: context for AI coding agents (save as CLAUDE.md in the hms-api repo root)

## Product
Hospital Management Software for Indian hospitals, built by ONE developer with AI agents.
Scope before go-live: ALL 12 modules (M01 registration, M02 OPD, M03 IPD, M04 EMR, M05 pharmacy, M06 lab, M07 radiology,
M08 billing + insurance, M09 ER / OT / ICU, M10 HR + payroll, M11 procurement + assets, M12 analytics), ABDM, patient portal,
notifications. Built phase by phase; the step prompt says which part of a spec to build now.
One deployment per hospital (not multi-tenant). Simplicity and correctness over cleverness.
Platform first: no Docker; infrastructure (CI, deploy, Sentry, R2, backups) arrives in step D01.
The frontend is a separate repo (hms-web) next to this one in the workspace; it talks to this API only over HTTP.
Module specs (workspace root) are the source of truth for behaviour: ../docs/specs/M01.md ... M12.md.
If code and spec disagree, write it in PROGRESS.md "Open questions"; never diverge silently.

## Stack (final; do not change without asking)
Node.js 22 (22.12+) · TypeScript strict (ESM) · Express 5 · PostgreSQL on Neon · Prisma ORM 7 with the Neon driver adapter
· Zod · jose (JWT) · argon2 · cookie-parser · helmet · cors · express-rate-limit · pino + pino-http · uuidv7
· date-fns + date-fns-tz · pdfmake · @asteasolutions/zod-to-openapi · Vitest + Supertest · pnpm.
From D01: Sentry, Cloudflare R2, Vercel (a VPS later), so the code must stay serverless-safe from day one.

## Database (Neon, no Docker)
- Branches: dev (daily work, .env), test (automated tests only, .env.test, wiped by tests), main (production from D01).
- DATABASE_URL = pooled connection (host has -pooler), used by PrismaClient through the Neon adapter.
- DIRECT_URL = direct connection, used by the Prisma CLI (migrations) via the Prisma config file. No url in schema.prisma.
- DB_BRANCH names the branch; the test setup refuses to reset anything unless DB_BRANCH=test.
- If prisma migrate dev asks to reset the dev database: stop and ask me.

## Folder structure
src/app.ts            Express app (middleware + routes), exported; Vercel uses it from D01
src/server.ts         app.listen() for local dev and the future VPS
src/config/env.ts     all env vars, validated with Zod at startup
src/lib/              prisma, logger, errors, audit, ids, money, time, numbering, jobs, notify, storage, pdf, openapi
src/middleware/       requestId, auth, requirePermission, validate, idempotency, errorHandler
src/modules/<name>/   routes.ts · service.ts (business rules + transactions) · schemas.ts (Zod + OpenAPI) · *.test.ts
api/index.ts          Vercel entry: export default app
prisma/               schema.prisma + migrations (connection settings live in the Prisma config file)
docs/                 checklists/ · decisions.md · deploy.md · runbook-restore.md
(specs and PROGRESS.md live in the workspace root: ../docs/specs, ../PROGRESS.md)

## Rules (non-negotiable)
- Routes are thin: validate input (Zod), call the service, return. Business rules live in service.ts.
- A module never queries another module's tables; it calls that module's service functions.
- Table names carry the module prefix: model BillingInvoice { ... @@map("billing_invoices") }.
- IDs: UUIDv7 (lib/ids.ts). Human numbers (UHID, bill no., receipt no.) only from lib/numbering.ts:
  gapless, per financial year (April-March), taken inside the caller's transaction with SELECT ... FOR UPDATE.
- Money: integer paise everywhere. DB column BigInt; API JSON sends paise as a number. Never floats,
  never rupees with decimals in calculations. GST per line, rounded to paise with one documented rule.
- Any write that touches money or stock runs inside prisma.$transaction(async (tx) => { ... }).
- Stock can never go negative: CHECK (qty >= 0) added by hand in migration SQL
  (prisma migrate dev --create-only, then edit the SQL) and also checked in the service.
- POST endpoints that create bills, payments, refunds or sales require an Idempotency-Key header;
  key + response stored for 24 h; a repeat returns the same response.
- Every create / update / cancel writes an audit row (actor, action, entity, entityId, before, after, at, ip). Append-only.
- Never hard-delete bills, payments, prescriptions or patients: cancel with a reason (credit note for money).
- Errors: RFC 7807 JSON {type, title, status, code, detail, errors?}. code is a stable UPPER_SNAKE string
  (e.g. PAYMENT_EXCEEDS_DUE) that the frontend relies on.
- Time: store timestamptz in UTC; format in IST (Asia/Kolkata) only in PDFs and reports.
- Privacy: no patient name, mobile or Aadhaar in logs (pino redact). Aadhaar is never stored.
- Settings over constants: GST rates, discount limits, cash limits, token reset time live in the settings table.
- All routes under /api/v1. Every route registers its Zod schemas in the OpenAPI registry;
  GET /api/v1/openapi.json serves the spec (hms-web generates its typed client from it with orval).
- Serverless-safe: no in-memory state between requests, files only through lib/storage.ts (local folder now, R2 from D01),
  no long work inside a request (lib/jobs.ts), one PrismaClient per process.

## Auth (own JWT)
- POST /api/v1/auth/login returns an access token (JWT, 15 min, in the JSON body) and sets a refresh token
  (random 256-bit) as an httpOnly, Secure, SameSite=Lax cookie with path /api/v1/auth, valid 8 h.
  (Secure is relaxed only on http://localhost in development.)
- Refresh tokens are stored hashed (sha256) in auth_sessions (userId, family, expiresAt, revokedAt, ip, userAgent),
  rotated on every /auth/refresh; reuse of a revoked token revokes the whole family.
- Passwords: argon2id. Login rate limit; account locked 15 min after 5 failures. Audit login success, failure, logout.
- Access token claims: sub (userId), roles, sid. requirePermission('billing.refund') checks the role-to-permission
  mapping from the DB (cached per instance for 60 s).
- Roles (seeded in A03): ADMIN, RECEPTIONIST, DOCTOR, NURSE, WARD_SISTER, CASHIER, BILLING_EXECUTIVE, INSURANCE_DESK,
  PHARMACIST, STORE_KEEPER, PURCHASE_OFFICER, LAB_TECHNICIAN, PATHOLOGIST, RADIOGRAPHER, RADIOLOGIST, ER_DOCTOR,
  OT_STAFF, ANAESTHETIST, HR_EXECUTIVE, PAYROLL_OFFICER, BIOMEDICAL_ENGINEER, ACCOUNTS, MANAGEMENT, HOD.

## How the agent works
1. Start: read CLAUDE.md, PROGRESS.md, the step prompt and the spec it names.
2. Show a short plan (files, tables, endpoints, tests). Wait for my "go".
3. Implement in small commits (Conventional Commits). Explain non-obvious code in plain words: the developer is learning.
4. Before saying done: pnpm lint && pnpm typecheck && pnpm test; show the output.
5. Tests are mandatory for money, stock, numbering, auth and permission rules.
6. End: update the workspace root PROGRESS.md, including "API ready for web" with the new endpoints.

## Do not
Add libraries not listed without asking · add Docker files · use floats for money · build SQL by string concatenation
· put secrets in code · disable lint or type rules · put business logic in routes · delete financial or clinical data
· point tests at any branch other than test.
```
