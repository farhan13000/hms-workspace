# HMS Solo Build: prompt pack

Generated from "HMS Solo Build.html" (the tracker page). Read by scripts/plan.mjs:
each "## <ID> · <title>" section holds its prompt in the first fenced block.
PLATFORM_FIRST.md overrides A01, W01, A02, G1, D01, the handoff prompt and the hms-api CLAUDE.md.

# Session prompts

## CLAUDE.md for the workspace root

Parent folder (hms/) mein, jahan se claude chalate ho (step S00). Dono repos ke beech ke rules.

```text
# HMS workspace: read this first (save as CLAUDE.md in the workspace root folder, e.g. hms/)

This folder holds separate git repositories that together make one product:
- hms-api/     Backend (Express 5 + Prisma + PostgreSQL). Its own rules: hms-api/CLAUDE.md
- hms-web/     Frontend staff app (React + Vite). Its own rules: hms-web/CLAUDE.md
- hms-site/    (Phase 7) Public website + patient portal (Next.js)
- hms-gateway/ (Phase 4) On-site service at the hospital: lab analyzers (HL7 / ASTM) and PACS (Orthanc) bridge
- docs/specs/  Module specs M01..M12: the source of truth for behaviour
- PROGRESS.md  The single progress tracker for the whole product

## Working rules across the repos
1. Before changing a repo, read that repo's CLAUDE.md and follow it.
2. Every step prompt names its repo (API, WEB or both). Change only the repo(s) the step names.
   You may READ the other repo to check request / response shapes, error codes or how a screen uses an endpoint.
   If a WEB step finds an API bug or a missing field: stop and tell me; fix it in hms-api only after my "go",
   with a test, as its own commit in hms-api.
3. Git: each repo commits separately. Run git with -C hms-api / -C hms-web (or cd into the repo).
   Never put one repo's files into the other. The workspace root may be its own small git repo that ignores
   hms-api/, hms-web/, hms-site/ and hms-gateway/.
4. The API is the source of truth for data shapes. hms-web gets types only from the generated client
   (pnpm -C hms-web api:gen reads http://localhost:4000/api/v1/openapi.json). Never copy backend files into the
   frontend, never import across repos, no shared package between repos.
5. Run locally: docker compose up -d inside hms-api (Postgres), then pnpm dev at the workspace root starts both
   (API on 4000, web on 5173).
6. Before saying "done": lint, typecheck and test (plus build for web) in every repo the step changed.
7. End of session: update the root PROGRESS.md (Done log with repo, "API ready for web", open questions).

## Do not
Move code between repos, create cross-repo imports or shared packages, or change the other repo's config without asking.
```

## CLAUDE.md for hms-api

Backend repo ke root mein ek baar (step A01). Stack, folder, rules aur JWT ka design.

```text
# HMS API: context for AI coding agents (save as CLAUDE.md in the hms-api repo root)

## Product
Hospital Management Software for Indian hospitals, built by ONE developer with AI agents.
Scope before go-live: ALL 12 modules (M01 registration, M02 OPD, M03 IPD, M04 EMR, M05 pharmacy, M06 lab, M07 radiology,
M08 billing + insurance, M09 ER / OT / ICU, M10 HR + payroll, M11 procurement + assets, M12 analytics), ABDM, patient portal,
notifications. Built phase by phase; the step prompt says which part of a spec to build now.
One deployment per hospital (not multi-tenant). Simplicity and correctness over cleverness.
The frontend is a separate repo (hms-web) next to this one in the workspace; it talks to this API only over HTTP.
Module specs (workspace root) are the source of truth for behaviour: ../docs/specs/M01.md ... M12.md.
If code and spec disagree, write it in PROGRESS.md "Open questions"; never diverge silently.

## Stack (final; do not change without asking)
Node.js 22 · TypeScript strict · Express 5 · PostgreSQL (Neon in the cloud, Docker locally) · Prisma · Zod
· jose (JWT) · argon2 · cookie-parser · helmet · cors · express-rate-limit · pino + pino-http · Sentry · uuidv7
· date-fns + date-fns-tz · pdfmake · @asteasolutions/zod-to-openapi · Vitest + Supertest · pnpm.
Deployed on Vercel for now (a VPS later), so the code must stay serverless-safe.

## Folder structure
src/app.ts            Express app (middleware + routes), exported; Vercel uses it
src/server.ts         app.listen() for local dev and the future VPS
src/config/env.ts     all env vars, validated with Zod at startup
src/lib/              prisma, logger, errors, audit, ids, money, time, numbering, jobs, notify, storage, pdf, openapi
src/middleware/       requestId, auth, requirePermission, validate, idempotency, errorHandler
src/modules/<name>/   routes.ts · service.ts (business rules + transactions) · schemas.ts (Zod + OpenAPI) · *.test.ts
api/index.ts          Vercel entry: export default app
prisma/               schema.prisma + migrations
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
- Serverless-safe: no in-memory state between requests, no local files (lib/storage.ts to Cloudflare R2),
  no long work inside a request (lib/jobs.ts), one PrismaClient per instance using the Neon pooled URL.

## Auth (own JWT)
- POST /api/v1/auth/login returns an access token (JWT, 15 min, in the JSON body) and sets a refresh token
  (random 256-bit) as an httpOnly, Secure, SameSite=Lax cookie with path /api/v1/auth, valid 8 h.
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
Add libraries not listed without asking · use floats for money · build SQL by string concatenation
· put secrets in code · disable lint or type rules · put business logic in routes · delete financial or clinical data.
```

## CLAUDE.md for hms-web

Frontend repo ke root mein ek baar (step W01). Stack, folder aur UI rules.

```text
# HMS Web: context for AI coding agents (save as CLAUDE.md in the hms-web repo root)

## Product
Staff web app of a Hospital Management Software for Indian hospitals, built by ONE developer with AI agents.
Users: receptionists, doctors, nurses, cashiers, pharmacists, accounts, management. Many are not tech-savvy and
work fast at a counter: simplicity is priority #1.
Screens for all 12 modules, built phase by phase: registration, OPD + token display, billing + insurance, pharmacy,
doctor and nurse screens (EMR, MAR), IPD bed board, lab, radiology, ER / OT / ICU, procurement, HR + payroll, reports.
The API is a separate repo (hms-api); its OpenAPI spec is at /api/v1/openapi.json.
Specs with wireframes (workspace root): ../docs/specs/M01.md ... M12.md. You may read ../hms-api to check endpoint shapes; do not change it unless the step says so.

## Stack (final; do not change without asking)
React 19 · Vite · TypeScript strict · React Router 7 · TanStack Query · axios · Zustand · React Hook Form + Zod
· Tailwind CSS + shadcn/ui · TanStack Table · Recharts · lucide-react · sonner · react-i18next (en, hi)
· react-to-print · JsBarcode · orval (API client generation) · Vitest + React Testing Library · Playwright · pnpm · Vercel.

## Folder structure
src/main.tsx · src/app/ (router.tsx, providers.tsx, layout/AppShell.tsx)
src/api/http.ts (axios instance + refresh interceptor) · src/api/generated/ (orval output, never edit by hand)
src/auth/ (auth store, RequireAuth, Can, usePermission)
src/components/ui/ (shadcn) · src/components/hms/ (PatientBanner, PageHeader, DataTable, Money, DateText,
  StatusBadge, ReasonDialog, ConfirmDialog, EmptyState, ErrorState, ScanInput, PrintLayout)
src/features/<module>/ (pages/, components/, hooks/, schemas.ts)
src/i18n/ (en.json, hi.json) · src/lib/format.ts (paise to "₹1,234.50", dates DD-MM-YYYY in IST)
(specs and PROGRESS.md live in the workspace root: ../docs/specs, ../PROGRESS.md)

## Rules
- API data only through the generated orval hooks (TanStack Query). After the API changes, run pnpm api:gen.
- Access token lives in memory (Zustand), never in localStorage. The refresh cookie travels with withCredentials;
  on 401 the interceptor calls /auth/refresh once (queueing parallel requests), retries, else logs out.
- Dev: Vite proxy /api to http://localhost:4000. Prod: Vercel rewrite /api/* to the API, so the cookie is first-party.
- Money arrives as integer paise. No float maths; display with <Money paise={...} />. Totals come from the API.
- Every form: React Hook Form + Zod; map API error codes (RFC 7807 code and errors[]) to field messages;
  disable submit while saving; send an Idempotency-Key (uuid made when the form opens) on bill, payment, refund, sale.
- Every page handles loading, empty and error states. No blank screens.
- Menus and buttons appear only with the permission (<Can permission="billing.refund">).
- All visible text through i18n (en + hi). Dates DD-MM-YYYY, times 12-hour IST.
- Counter speed: sensible Tab order, Enter submits, focus the first field, search box focused on load,
  barcode scanners work as keyboard input (ScanInput).
- Print: A4 / A5 for bills and prescriptions, 80 mm thermal for receipts and tokens (react-to-print + print CSS).
- Look: light theme, clean, 16px base text; domain colours: access teal #0E7C7B, clinical #B4442E,
  pharmacy #7A4EB5, billing #2F5DA8, admin #3D7A3A, reports #3949AB.
- Accessibility: a label on every input, visible focus, 44px touch targets.

## How the agent works
1. Start: read CLAUDE.md, PROGRESS.md, the step prompt and the spec wireframes it names.
2. Show a short plan (pages, components, hooks, tests). Wait for my "go".
3. Implement in small commits (Conventional Commits). Explain non-obvious code in plain words: the developer is learning.
4. Before saying done: pnpm lint && pnpm typecheck && pnpm test && pnpm build; show the output.
5. Tests: components with logic, format helpers, and one Playwright flow per module.
6. End: update the workspace root PROGRESS.md.

## Do not
Add libraries not listed without asking · call fetch directly instead of the generated hooks · store tokens in localStorage
· compute money in floats · hard-code text without i18n · edit src/api/generated by hand.
```

## PROGRESS.md template

Sirf workspace root mein ek file, dono repos ke liye. Agent har session ke end mein update karta hai.

```text
# PROGRESS (workspace root): one tracker for hms-api + hms-web; the agent updates it every session

## Now
- Current step: S00 (repo: workspace, started DD-MM-YYYY)
- Next ready: A01, W01
- Blocked: none

## Done log (newest first)
| Date | Step | Repo | What was delivered | Commit |
|------|------|------|--------------------|--------|

## API ready for web (endpoints finished, tested and in openapi.json)
| Endpoint | Purpose | Since step | Used by web step |
|----------|---------|------------|------------------|

## Decisions (one line each)

## Open questions (spec or client)
| # | Step | Question | Status |

## Notes for the next session
```

## Resume prompt

Har naye session ki pehli line. claude hamesha workspace root se chalao.

```text
Read ./CLAUDE.md and ./PROGRESS.md (workspace root) first. Then reply with exactly:
1. Current step, its repo(s), and what is left in it.
2. Steps done (IDs only).
3. Blockers or open questions.
4. The next step you recommend and why (its dependencies must be done; a WEB step needs its endpoints in
   "API ready for web").
Do not write code yet. When I reply "go <STEP-ID>", read the CLAUDE.md of the repo(s) that step names and follow its prompt.
```

## Close-out prompt

Har session ke end mein: tests, PROGRESS.md, commit message.

```text
We are ending this session. Do not start new work.
1. In every repo this session changed, run pnpm lint && pnpm typecheck && pnpm test (and pnpm build in hms-web).
   Paste a short summary per repo.
2. List what changed (per repo) and what is NOT finished.
3. Check the step's acceptance points one by one: met / not met (with evidence).
4. Update the root PROGRESS.md: Now, Done log row with repo (if finished), "API ready for web", decisions,
   open questions, notes for the next session.
5. Propose commit messages separately for each repo (git -C hms-api ..., git -C hms-web ...).
   Say "Step done" only if every acceptance point is met.
```

## API → Web handoff prompt

API step ke baad: agent khud API chalakar web ka client generate karta hai aur shapes check karta hai.

```text
API step <API-STEP-ID> is done; the next step is a WEB step.
1. If the API is not running: docker compose up -d inside hms-api, then pnpm -C hms-api dev.
2. Run pnpm -C hms-web api:gen and list the hooks and types that were added or changed.
3. Fix TypeScript errors in hms-web caused by changed types (no other behaviour changes).
4. From PROGRESS.md "API ready for web", list the endpoints the next WEB step will use. Read their routes and
   schemas in hms-api to confirm request / response shapes and error codes the screens must handle.
Then wait for "go <WEB-STEP-ID>".
```

# Step prompts

<!-- Phase 0 · Foundation -->

## S00 · Workspace setup (both repos in one folder)

Repo: ALL · Depends on: none

```text
Step S00 · Workspace setup. Run claude from the parent folder that contains both repos.

Do:
1. Layout: hms/ (workspace root) containing hms-api/ and hms-web/ (the two existing git repos, unchanged inside).
2. Root files: CLAUDE.md (paste the workspace context), PROGRESS.md (template), docs/specs/ with the spec text of
   all modules M01 to M12, .gitignore ignoring hms-api/, hms-web/, hms-site/ and node_modules.
3. Root package.json (private) with scripts: dev (concurrently runs pnpm -C hms-api dev and pnpm -C hms-web dev),
   check (lint + typecheck + test in both repos), api:gen (pnpm -C hms-web api:gen). concurrently is the only root dependency.
4. Optional but recommended: git init the root as a private hms-workspace repo so CLAUDE.md, PROGRESS.md and specs are
   versioned on GitHub.
5. Verify: the agent can list files in both repos; git -C hms-api status and git -C hms-web status both work.

Acceptance:
- Folder layout as above; root CLAUDE.md, PROGRESS.md and docs/specs exist; pnpm dev at the root is wired
  (it starts both apps once A01 and W01 are done).

Next: A01 and W01.
```

## A01 · hms-api repo setup

Repo: API · Depends on: S00 · W01 saath mein kar sakte ho

```text
Step A01 · hms-api repo setup.
Goal: a clean TypeScript Express project that runs locally and on CI.

Do:
1. pnpm project: TypeScript strict ("strict": true, "noUncheckedIndexedAccess": true), tsx for dev, tsup for build.
   Scripts: dev, build, start, lint, typecheck, test, db:migrate, db:seed, db:studio; postinstall runs prisma generate.
2. ESLint (typescript-eslint) + Prettier + EditorConfig; .nvmrc = 22; .gitignore; .env.example with every variable.
3. docker-compose.yml: postgres:16 on port 5432 with databases hms and hms_test.
4. Express 5 skeleton: src/app.ts (helmet, cors with CORS_ORIGIN + credentials, express.json limit 1mb, cookie-parser,
   pino-http, GET /api/v1/health returning {status:"ok", time}); src/server.ts (PORT, default 4000);
   api/index.ts exporting the app for Vercel; src/config/env.ts validating env with Zod.
5. Prisma init (postgresql) with url = DATABASE_URL and directUrl = DIRECT_URL; first migration.
6. Vitest + Supertest with one test for /health (test DB = hms_test).
7. GitHub Actions on push and PR: install, lint, typecheck, test (Postgres service container).
8. Files: hms-api/CLAUDE.md (paste the hms-api context), docs/decisions.md, README with setup steps.
   (PROGRESS.md and docs/specs live in the workspace root from S00; do not duplicate them here.)

Acceptance:
- pnpm dev serves /api/v1/health; docker compose up starts Postgres.
- pnpm lint, typecheck and test pass locally and on GitHub Actions.

Next: A02 (W01 can run in parallel in hms-web).
```

## W01 · hms-web repo setup

Repo: WEB · Depends on: S00 · A01 ke saath chal sakta hai

```text
Step W01 · hms-web repo setup.

Do:
1. Vite + React 19 + TypeScript strict with pnpm. Scripts: dev, build, preview, lint, typecheck, test, e2e, api:gen.
2. Tailwind CSS + shadcn/ui (light theme, 16px base, CSS variables for the domain colours in CLAUDE.md).
   Add: button, input, label, select, textarea, dialog, sheet, dropdown-menu, table, tabs, badge, card, form,
   sonner, skeleton, tooltip, popover, command, calendar.
3. React Router 7, TanStack Query (retry 1; no refetch on window focus for forms), Zustand, React Hook Form + Zod,
   react-i18next with en.json and hi.json, lucide-react.
4. Vite dev proxy: /api to http://localhost:4000. vercel.json: SPA fallback and a rewrite from /api/(.*) to
   <API_URL>/api/$1 (document where API_URL is set).
5. orval config: input http://localhost:4000/api/v1/openapi.json, output src/api/generated, client react-query,
   using the axios instance from src/api/http.ts.
6. ESLint + Prettier, Vitest + React Testing Library, Playwright with one smoke test.
7. GitHub Actions: install, lint, typecheck, test, build.
8. Files: hms-web/CLAUDE.md (paste the hms-web context), README with setup steps.
   (PROGRESS.md and docs/specs live in the workspace root from S00.)

Acceptance:
- pnpm dev shows a placeholder page; lint, typecheck, test and build pass locally and on CI.

Next: W02 (needs A03 for login).
```

## A02 · API core libraries

Repo: API · Depends on: A01

```text
Step A02 · API core libraries (every module uses these; take care).

Do (src/lib and src/middleware, each with tests):
1. lib/prisma.ts: one PrismaClient per instance (safe with dev hot reload).
2. lib/errors.ts: AppError(status, code, detail, errors?) + helpers (badRequest, notFound, conflict, forbidden).
   middleware/errorHandler.ts: RFC 7807 JSON; Zod errors become 422 with errors[] {path, message};
   unknown errors become 500 with code INTERNAL, logged and sent to Sentry; no stack traces in production.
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
   Test: 200 concurrent calls give 200 unique consecutive numbers.
10. lib/openapi.ts: zod-to-openapi registry; GET /api/v1/openapi.json; Swagger UI at /api/v1/docs in dev only.
11. Interfaces with simple implementations for now: lib/jobs.ts enqueue(name, payload) (runs inline after the response),
    lib/notify.ts send({channel, to, template, data}) (logs to a notification table, no real SMS yet),
    lib/storage.ts put / get / signedUrl (Cloudflare R2 when env is set, local folder only in dev).

Acceptance:
- All tests green, including the numbering concurrency test.
- Error responses match RFC 7807; a test that logs a patient object shows no name or mobile in the output.

Next: A03.
```

## A03 · Auth: JWT, roles, permissions

Repo: API · Depends on: A02

```text
Step A03 · Authentication and permissions (own JWT). Follow the "Auth (own JWT)" section of CLAUDE.md exactly.

Do:
1. Prisma models: User (id, username unique, name, mobile, passwordHash, isActive, mustChangePassword, failedLogins,
   lockedUntil, lastLoginAt), Role (code, name), Permission (code, module, description), RolePermission, UserRole,
   AuthSession (id, userId, refreshTokenHash, family, expiresAt, revokedAt, ip, userAgent).
2. Endpoints: POST /auth/login, POST /auth/refresh, POST /auth/logout, POST /auth/logout-all, GET /auth/me
   (user, roles, permissions), POST /auth/change-password.
3. middleware/auth.ts (verify the access token with jose, set req.user) and requirePermission(code).
4. User admin (admin.users.*): list, create (temporary password, mustChangePassword = true), edit, deactivate,
   reset password, assign roles. Every change audited.
5. Seed: the roles listed in CLAUDE.md, the permission catalog (patient.*, opd.*, ipd.*, emr.*, nursing.*, pharmacy.*,
   stock.*, billing.*, insurance.*, lab.*, radiology.*, er.*, ot.*, icu.*, procurement.*, assets.*, hr.*, payroll.*, reports.*, abdm.*, admin.*)
   with default role mapping, and one admin user from env (ADMIN_USERNAME, ADMIN_PASSWORD).
6. Rate limit /auth/login (10 per minute per IP); lock the account 15 minutes after 5 failures.

Tests: login ok / wrong password / locked; refresh rotation; reuse of an old refresh token revokes the family;
logout and logout-all; permission allowed and denied; a deactivated user cannot log in.

Acceptance:
- All tests green. Cookie is httpOnly, Secure in production, SameSite=Lax, path /api/v1/auth.
- No password or token appears in logs.

Next: W02 and A04.
```

## W02 · App shell, login, base components

Repo: WEB · Depends on: W01, A03

```text
Step W02 · App shell, login and base components.
Needs A03. First run the handoff prompt (it starts the API and runs api:gen).

Do:
1. src/api/http.ts: axios instance (baseURL /api/v1, withCredentials), adds the access token; on 401 calls
   /auth/refresh once (queue parallel requests), retries, else logs out.
2. src/auth/: Zustand store (user, roles, permissions, accessToken in memory); on app load call /auth/refresh then
   /auth/me; RequireAuth route guard; <Can permission>; usePermission hook.
3. Pages: Login (username, password with show / hide, messages for API codes, locked-account message),
   forced Change password when mustChangePassword, 403 and 404 pages.
4. AppShell: sidebar from a menu config (label key, icon, path, permission, domain colour), top bar with hospital name,
   global patient-search box (placeholder for now), en / hi toggle, user menu (change password, logout,
   logout all devices). Collapsible sidebar; works at 1366x768 and on a tablet.
5. Idle lock: after 15 minutes without activity show a lock screen asking for the password again.
6. components/hms first set: PageHeader, Money, DateText, StatusBadge, EmptyState, ErrorState, ConfirmDialog,
   ReasonDialog (reason required), DataTable (TanStack Table with server pagination, sorting, search, column toggle).
7. Admin > Users page (list, create, edit, deactivate, reset password, assign roles) on the A03 endpoints.

Acceptance:
- Admin login works end to end; a RECEPTIONIST sees a different menu than ADMIN.
- Token refresh works after expiry (test with a 1-minute access token in dev).
- Every page has loading, empty and error states; texts exist in en and hi.

Next: W03.
```

## A04 · Masters, settings, numbering formats

Repo: API · Depends on: A03

```text
Step A04 · Masters, settings and numbering formats (API). Module folder: src/modules/masters.

Do:
1. Prisma models: HospitalProfile (single row: name, address, GSTIN, phone, email, logo file key, registration no.),
   Department (code, name, type CLINICAL / SERVICE / ADMIN, isActive), Doctor (userId optional, name, qualification,
   registrationNo + council, departmentId, consultation fee and follow-up fee in paise, follow-up days, isActive),
   ServiceCategory, Service (code, name, categoryId, departmentId, rate paise, gstRate in basis points, hsnSac, isActive),
   PayerType (CASH, CORPORATE; TPA later).
2. CRUD endpoints with permissions admin.masters.*; list endpoints with search + pagination; deactivate instead of delete;
   duplicate code returns 409 CODE_EXISTS; every change audited.
3. Settings: GET /settings, PUT /settings/:key validated by that key's Zod schema. Keys: token reset time,
   cash payment limit, discount limit per role, bill footer text, receipt paper size, near-expiry days.
4. Numbering formats: GET / PUT for UHID, OPD token, invoice, receipt, refund, pharmacy sale, GRN; preview of the next number.
5. Seed: realistic demo data for a 100-bed hospital (12 departments, 20 doctors, about 150 services).
   GST rates come from the master; mark in PROGRESS.md "Open questions" that rates must be confirmed with the client's CA.

Tests: validation, duplicate codes, deactivated items hidden from picker endpoints, settings validation.

Acceptance:
- All endpoints appear in openapi.json; seed loads; tests green; "API ready for web" updated.

Next: W03.
```

## W03 · Masters & settings screens

Repo: WEB · Depends on: W02, A04

```text
Step W03 · Master and settings screens. First run the handoff prompt (it starts the API and runs api:gen).

Do:
1. Admin section pages: Hospital profile, Departments, Doctors, Service categories, Services
   (rate typed in ₹ and sent as paise, GST select, HSN/SAC), Settings (a form per key), Numbering formats with live preview.
2. Pattern: DataTable list + side Sheet form; deactivate via ConfirmDialog; search and filters.
3. Stretch: bulk import of services from CSV (preview, row validation, submit).

Acceptance:
- An admin sets up the hospital from an empty database without touching the DB.
- Forms validate with Zod and show API errors on the right fields; en / hi texts present.

Next: D01, then A05.
```

## D01 · Deploy on Vercel + Neon, backups, Sentry

Repo: OPS · Depends on: A03, W02 · W03 ke baad ya saath

```text
Step D01 · Deploy to Vercel + Neon, backups and monitoring.

Do:
1. Neon: project in the region closest to India; branches main (production) and dev; pooled DATABASE_URL + DIRECT_URL.
   Migrations run with prisma migrate deploy from GitHub Actions, not from the Vercel build.
2. hms-api on Vercel: function region matching Neon; env vars (DATABASE_URL, DIRECT_URL, JWT secrets, CORS_ORIGIN,
   ADMIN_*, SENTRY_DSN, R2_*); /api/v1/health works.
3. hms-web on Vercel: API_URL set; vercel.json rewrite /api/* to the API so the refresh cookie is first-party.
   Custom domains if available (app.<domain>; the API can stay behind the rewrite).
4. Preview deployments for PRs; previews use the Neon dev branch.
5. Sentry in both repos (release = git sha, PII scrubbing on).
6. Backup: GitHub Action every night 02:00 IST: pg_dump of Neon main, gzip, upload to a Cloudflare R2 bucket
   (keep 30 days). docs/runbook-restore.md with exact commands; do one test restore into local Docker Postgres
   and record the time taken.
7. docs/deploy.md: deploy, roll back (Vercel instant rollback; only additive migrations per release), rotate secrets.

Acceptance:
- Production URL: login works, users and masters load. A PR gets a preview.
- A backup file is in R2 and a restore was tested.

Next: G1.
```

## G1 · Foundation gate (v0.1.0)

Repo: ALL · Depends on: W03, A04, D01

```text
Step G1 · Foundation gate. Check with me item by item and fix gaps before modules start:
1. CI green in both repos; production deploy works; backup + test restore done.
2. Auth: login, refresh, logout, lock and permissions tested.
3. Core libs: errors, audit, idempotency, numbering (concurrency test) and money helpers tested.
4. Hospital set up from the UI; seed loads on a fresh database.
5. PROGRESS.md current in both repos; open questions listed.
Output a short readiness report (pass / fail per item). When all pass, tag v0.1.0 in both repos.
```

<!-- Phase 1 → Patient access + OPD -->

## A05 · M01 Patient registration API

Repo: API · Depends on: G1

```text
Step A05 · M01 Patient registration API.
Read docs/specs/M01.md (Data model, Rules, Edge cases, APIs, Test cases). Build the scope below; ABHA linking comes in A25.

Do (src/modules/patient):
1. Models: Patient (id, uhid unique, title, firstName, middleName, lastName, sex, dateOfBirth or ageYears +
   isAgeEstimated, mobile, altMobile, email, address, city, district, state, pincode, bloodGroup, maritalStatus,
   guardian name + relation, emergency contact, abhaNumber (nullable, later), isMlc, photo file key,
   status ACTIVE / MERGED / INACTIVE, mergedIntoId), PatientAlert (allergy / alert text, severity).
2. Endpoints: POST /patients (UHID from numbering, Idempotency-Key, audit); GET /patients/:id;
   PATCH /patients/:id (audit before / after); GET /patients/search?q= (UHID exact, mobile exact, name fuzzy with
   pg_trgm; top 20); POST /patients/duplicate-check (same mobile + similar name + same DOB / age gives scored candidates);
   POST /patients/:id/merge (admin, reason; survivor kept, other marked MERGED); GET /patients/:id/card (barcode = UHID).
3. Rules from the spec: mandatory fields, mobile = 10 digits starting 6-9, age from DOB, names trimmed and title-cased,
   duplicate warning before create (client confirms with force = true).
4. Migration enabling pg_trgm and the name index.

Tests: gapless UHID, duplicate detection cases from the spec, search by UHID / mobile / partial name, merge rules,
audit rows, permission checks.

Acceptance:
- docs/checklists/M01.md maps every rule to a test; openapi.json updated; "API ready for web" lists the endpoints.

Next: W04.
```

## W04 · M01 Patient screens

Repo: WEB · Depends on: A05

```text
Step W04 · M01 Patient screens. First run the handoff prompt (it starts the API and runs api:gen). Read the M01 wireframes.

Do:
1. Register patient: one calm column form in sections (basic, contact, address, other), keyboard-first;
   age and DOB fill each other; duplicate-check dialog before save ("Use this patient" / "Create anyway");
   on success show the UHID large with Print card and Book OPD buttons.
2. Search: global box in the top bar (UHID / mobile / name; keyboard-navigable results) + full search page with DataTable.
3. Patient profile: PatientBanner (name, age / sex, UHID, mobile, alerts, MLC tag) + tabs: Details (edit; ReasonDialog
   for sensitive fields), Visits (empty for now), Bills (empty for now).
4. Registration card / wristband print (react-to-print, JsBarcode; 80 mm and A5 layouts).
5. Merge patients (admin): pick two, compare side by side, choose survivor, reason, confirm.

Tests: form validation and duplicate dialog (RTL); Playwright: register, search, open profile, print card.

Acceptance:
- A receptionist registers a walk-in patient in under 60 seconds using only the keyboard; en / hi texts.

Next: A06.
```

## A06 · M02 OPD appointments & token API

Repo: API · Depends on: A05

```text
Step A06 · M02 OPD appointments and token queue API. Read docs/specs/M02.md. Scope of this step:

Do (src/modules/opd):
1. Models: DoctorSchedule (doctorId, weekday, startTime, endTime, slotMinutes, maxPatients, room), ScheduleException
   (date, leave or extra session), Appointment (patientId, doctorId, date, slotTime, type NEW / FOLLOW_UP,
   source COUNTER / PHONE / WEBSITE, status BOOKED / CHECKED_IN / IN_CONSULT / COMPLETED / CANCELLED / NO_SHOW, visitId),
   OpdVisit (patientId, doctorId, departmentId, visitDate, tokenNo, priority, status, fee paise, feeReason).
2. Endpoints: free / booked slots for a doctor and date; book; reschedule; cancel (reason); check-in (creates OpdVisit
   with a token per doctor per day, reset at the configured time); walk-in visit; doctor queue (by token, priority
   for emergency / senior citizen); call next; start consult; complete; mark no-show (day-end job endpoint).
3. Follow-up rule: within the doctor's follow-up days after a paid visit, apply the follow-up fee automatically and store why.
4. Token display: GET /opd/display?doctorIds=... gives now serving + next 5 per doctor; protected by a display-device token.
5. The consultation charge is wired to billing in A07; for now store the fee on the visit.

Tests: slots with exceptions; double booking prevented (unique constraint); token numbers unique and sequential per doctor
per day under concurrency; follow-up fee rule; invalid status change returns 409 INVALID_STATUS.

Acceptance:
- docs/checklists/M02.md; openapi.json updated; "API ready for web" updated.

Next: W05.
```

## W05 · M02 OPD screens + TV token display

Repo: WEB · Depends on: A06, W04

```text
Step W05 · M02 OPD screens and token display. First run the handoff prompt (it starts the API and runs api:gen). Read the M02 wireframes.

Do:
1. Front-desk OPD page: choose doctor and date, slot grid, book for a searched patient (or register inline),
   check-in, walk-in, cancel / reschedule with reason; print the token slip (80 mm).
2. Reception queue board: a column per doctor with waiting / in consultation / done counts; department filter.
3. Doctor queue page: today's list, call next, start, complete, no-show.
4. TV display page (/display): full screen, large numbers, polling every 5 s, Hindi + English, device token from settings.
5. Patient profile > Visits tab shows OPD visits.

Tests: booking flow (RTL); Playwright: book, check-in, token printed, doctor calls next, display shows the token.

Acceptance:
- Check-in to printed token in under 30 seconds; display readable from 5 metres on a 32-inch TV.

Next: A07.
```

<!-- Phase 2 → Billing, pharmacy, OPD EMR -->

## A07 · M08 OP billing API (money)

Repo: API · Depends on: A06

```text
Step A07 · M08 OP billing API. The most critical module: money. Read docs/specs/M08.md (OP billing, payments,
receipts, refunds, cashier shifts). Scope of this step (IP billing comes in A14, insurance in A15):

Do (src/modules/billing):
1. Models: Invoice (number from numbering, patientId, visitId, payerType, status DRAFT / FINAL / CANCELLED; totals in paise:
   gross, discount, taxable, gst, net, paid, due), InvoiceLine (serviceId or source, description, qty, rate, discount,
   gstRate, gst, amount), Charge (unbilled charges), Payment (receiptNo, invoiceId, mode CASH / UPI / CARD / CHEQUE, amount,
   reference, shiftId, status), Refund (number, invoiceId, paymentId, amount, reason, approvedBy), CreditNote,
   CashierShift (userId, openedAt, openingCash, closedAt, expected per mode, counted, difference, approvedBy).
2. Charge capture: service function addCharge({patientId, visitId, serviceId or description, qty, rate, sourceModule,
   sourceRef}), unique on sourceModule + sourceRef, so a retry never double-charges. Wire A06 check-in to it
   (consultation fee).
3. Endpoints: create bill (from open charges or manual services); add / remove lines while DRAFT; discount (limit per role
   from settings, above the limit needs an approver); finalize (number assigned, totals frozen, GST per line);
   collect payment (Idempotency-Key, cash limit from settings, partial payments); cancel invoice (reason, permission,
   only with no unrefunded payments); refund (reason, approval, cannot exceed paid); open / close shift (expected vs
   counted per mode; a difference needs approval); invoice and receipt PDFs with pdfmake (hospital header, GSTIN,
   patient, lines, tax summary, amount in words, footer from settings).

Tests (many): totals and GST rounding, discount limits, double payment with the same Idempotency-Key gives one payment,
overpayment returns 422 PAYMENT_EXCEEDS_DUE, cancel rules, refund limits, shift expected amounts, gapless invoice and
receipt numbers, addCharge idempotent.

Acceptance:
- docs/checklists/M08.md maps rules to tests; PDFs render Hindi and English names correctly; "API ready for web" updated.

Next: W06.
```

## W06 · M08 Billing counter + printing

Repo: WEB · Depends on: A07, W05

```text
Step W06 · M08 Billing screens and printing. First run the handoff prompt (it starts the API and runs api:gen). Read the M08 wireframes.

Do:
1. Billing counter: search patient, see open charges and draft bill, add services (searchable picker with rate),
   qty, line discount, bill discount (approval dialog above limit), live totals from the API, finalize,
   collect payment (split modes, UPI reference, card last 4 digits), print receipt (80 mm) and invoice (A4).
2. Bills list (filters: date, status, mode, cashier) and bill detail with payments, refunds and audit trail.
3. Cancel bill and refund flows with ReasonDialog and approval.
4. Cashier shift: open (opening cash), live summary, close with a denomination-count helper, difference approval.
5. Patient profile > Bills tab.

Tests: payment form (RTL); Playwright: OPD check-in, consultation charge appears, bill, pay cash, receipt printed,
shift close shows the amount.

Acceptance:
- OPD consultation bill + payment + receipt in under 45 seconds; double-click never creates two payments.

Next: A08.
```

## A08 · M05 Medical store + stock API

Repo: API · Depends on: A07

```text
Step A08 · M05 Medical store (pharmacy) and stock API. Read docs/specs/M05.md (OP pharmacy) and the stock rules in
docs/specs/M11.md if you have it.

Do (src/modules/stock and src/modules/pharmacy):
1. Stock models: Item (code, name, genericName, form, strength, manufacturer, schedule NONE / H / H1 / X, hsn, gstRate,
   packSize, unit, barcode, reorderLevel, isActive), Supplier (name, GSTIN, drug licence no., contact), Store (main store
   for now), Batch (itemId, batchNo, expiry, mrp per unit paise, purchaseRate, supplierId), StockBalance (storeId, batchId,
   qty with CHECK qty >= 0), StockLedger (append-only: PURCHASE / SALE / RETURN / ADJUST / EXPIRE, qty +/-, ref,
   balanceAfter, at, by).
2. Purchase: GRN (supplier, invoice no. and date, lines with batch, expiry, qty, free qty, rate, MRP, GST); finalize posts
   stock + ledger in one transaction; purchase return.
3. Sale: patient or walk-in (name + mobile); FEFO batch suggestion (earliest expiry first, skip expired and near-expiry per
   setting); price never above MRP (422 PRICE_ABOVE_MRP); Schedule H / H1 needs doctor name + prescription reference and
   H1 sales go to the H1 register; finalize: conditional stock decrement, ledger, bill through billing (pharmacy invoice
   series) with Idempotency-Key; sale return within the configured days, with reason.
4. Barcode: find items by barcode / code; scanning a batch on sale validates it (422 BATCH_MISMATCH).
5. Report endpoints: stock by item / batch, near-expiry (30 / 60 / 90 days), expired, reorder list, H1 register, daily sales.

Tests: FEFO picks; two parallel sales of the last unit, only one succeeds; MRP rule; H1 register entry; purchase balances;
sale return; ledger balanceAfter consistent.

Acceptance:
- docs/checklists/M05.md; "API ready for web" updated.

Next: W07.
```

## W07 · M05 Medical store screens

Repo: WEB · Depends on: A08, W06

```text
Step W07 · M05 Medical store screens. First run the handoff prompt (it starts the API and runs api:gen). Read the M05 wireframes.

Do:
1. Item master and supplier master pages.
2. GRN entry: fast keyboard grid, totals, check against the supplier invoice total.
3. Sale counter: patient search or walk-in, scan / search item, FEFO batch with expiry and MRP, qty, discount, totals,
   payment, print bill (80 mm / A5) with a Hindi dosage line.
4. Sale return; stock pages (current stock, near-expiry, reorder list, ledger per item); H1 register view and print.

Tests: sale form (RTL); Playwright: GRN, stock visible, sale with scan, bill printed, stock reduced.

Acceptance:
- A 3-item sale with a scanner takes under 60 seconds; expired batches cannot be sold.

Next: A09.
```

## A09 · M04 Basic OPD EMR API

Repo: API · Depends on: A06 · A07/A08 ke baad karna behtar

```text
Step A09 · M04 Basic OPD EMR API. Read docs/specs/M04.md (OPD consult, vitals, notes, prescription). Scope of this step (inpatient EMR comes in A12):

Do (src/modules/emr):
1. Models: Vitals (visitId, temperature, pulse, BP systolic / diastolic, respRate, spo2, weight, height, bmi, recordedBy, at),
   ConsultNote (visitId, complaints, history, examination, diagnosis text + optional ICD-10 code, advice, followUpDate,
   status DRAFT / SIGNED, signedAt), Addendum, Prescription + PrescriptionItem (drug from the pharmacy item master or a free-text
   generic name, dose, frequency in 1-0-1 notation, timing before / after food, duration days, route, instructions in en + hi).
2. Endpoints: record vitals; visit clinical summary; save draft note; sign note (immutable after signing, changes only as
   addendum); create / update prescription while draft; sign; prescription PDF (doctor name + registration no., hospital
   header, Rx lines, Hindi instructions, follow-up date); patient history (past visits with diagnoses and prescriptions).
3. Templates: each doctor's favourite prescription sets and note templates.
4. Safety: warn (do not block) when a drug matches a patient allergy text; duplicate drug warning.

Tests: signing makes the note immutable; addendum flow; allergy warning; 1-0-1 parsing; only the visit's doctor (or allowed
roles) can sign.

Acceptance:
- docs/checklists/M04.md; "API ready for web" updated.

Next: W08.
```

## W08 · M04 Doctor screen + Rx print

Repo: WEB · Depends on: A09, W05

```text
Step W08 · Doctor consult screen and prescription print. First run the handoff prompt (it starts the API and runs api:gen). Read the M04 wireframes.

Do:
1. Doctor workspace opened from the doctor queue: PatientBanner with allergies; left: past visits; centre: vitals (also a
   nurse entry form), complaints / examination / diagnosis with templates and quick picks, prescription grid (drug search,
   1-0-1 picker, duration, timing, favourites); right: follow-up date and advice.
2. Autosave draft every 20 seconds; Sign & print (A5 / A4); Complete visit moves the queue.

Tests: prescription grid (RTL); Playwright: call patient, vitals, note, Rx, sign, print, next patient.

Acceptance:
- A routine follow-up consult takes under 2 minutes; nothing typed is lost on refresh.

Next: A11.
```

<!-- Phase 3 → Inpatient -->

## A11 · M03 IPD admission & beds API

Repo: API · Depends on: A07, A09

```text
Step A11 · M03 IPD admission and bed management API. Read docs/specs/M03.md.

Do (src/modules/ipd):
1. Location masters: Block, Floor, Ward (type GENERAL / SEMI_PRIVATE / PRIVATE / ICU / NICU / HDU / ER / DAYCARE, gender rule),
   Room, Bed (category, tariff category, isolation capable, status AVAILABLE / OCCUPIED / RESERVED / CLEANING / BLOCKED).
2. Admission: from OPD / ER / direct; admitting doctor, department, diagnosis, expected stay, bed request; estimate shown;
   deposit collected through billing (A07 payment with an IP account); admission number from numbering; consent capture (file).
3. Bed allocation and live bed board: a bed can never hold two active admissions (partial unique index + test);
   transfers (bed / ward / doctor) with reason and history; bed holds; housekeeping status after discharge (cleaning turnaround).
4. Attendant passes, visitor log (basic), MLC flag carried from registration.
5. Discharge flow: discharge advice by doctor; checklist that waits for clearances (pharmacy returns cleared, billing cleared,
   discharge summary signed); discharge types (normal, LAMA, DAMA, referred, death); bed released to CLEANING.
6. Events / service calls: admission and transfer notify billing (bed charge category) and pharmacy (ward location).

Tests: double allocation impossible under concurrency; status transitions (409 INVALID_STATUS); discharge blocked until all
clearances; transfer history.

Acceptance:
- docs/checklists/M03.md; "API ready for web" updated.

Next: W10.
```

## W10 · M03 Admission desk + bed board

Repo: WEB · Depends on: A11, W06

```text
Step W10 · M03 IPD screens. First run the handoff prompt. Read the M03 wireframes.

Do:
1. Admission desk: patient search, admission form, bed picker (by ward / category / gender rule), estimate and deposit
   collection, admission slip + wristband print.
2. Bed board: wards as grids, colour by status, filters, click a bed for patient summary; live refresh (polling 15 s).
3. Transfer dialog, discharge advice list, discharge checklist screen showing pending clearances, housekeeping view
   (beds in CLEANING with timer, mark ready).
4. Ward / room / bed masters in Admin.

Tests: admission flow (RTL); Playwright: admit, transfer, discharge with clearances, bed becomes available.

Acceptance:
- Admission in under 5 minutes; bed board readable for 100+ beds on one screen.

Next: A12.
```

## A12 · M04 Inpatient EMR: nursing, MAR, discharge summary

Repo: API · Depends on: A11, A09

```text
Step A12 · M04 Inpatient EMR API. Read the inpatient parts of docs/specs/M04.md.

Do (src/modules/emr, src/modules/nursing):
1. Doctor orders for admitted patients (CPOE): medication orders (drug, dose, route, frequency, start / stop, PRN, STAT),
   lab / radiology / procedure orders (sent to those modules later), diet, nursing instructions; order status and cancel with reason.
2. Daily progress notes (SOAP), consultant visit notes (also create a visit charge through billing), referral notes.
3. Nursing: admission assessment, vitals chart (frequency per order), intake / output, nursing notes per shift, care plan tasks,
   handover notes, fall / pressure-sore risk scores.
4. MAR: schedule generated from medication orders; administer with barcode check of patient wristband + drug (right patient,
   drug, dose, time); hold / refuse with reason; late-dose flag.
5. Discharge summary: auto-filled from admission, diagnoses, procedures, investigations, treatment, condition at discharge,
   medications on discharge, follow-up; doctor signs (immutable after sign, addenda only); PDF.
6. Death: MCCD fields and death summary (with approval).

Tests: MAR schedule generation; wrong-patient scan blocked (422 PATIENT_MISMATCH); signed summary immutable; order cancel stops
future MAR entries.

Acceptance:
- docs/checklists/M04-inpatient.md; "API ready for web" updated.

Next: W11.
```

## W11 · M04 Ward nursing + MAR + discharge summary screens

Repo: WEB · Depends on: A12, W10, W08

```text
Step W11 · Inpatient EMR screens. First run the handoff prompt. Read the M04 wireframes.

Do:
1. Doctor IP workspace: patient list by ward / my patients, orders panel (medications, investigations, diet), progress notes,
   discharge summary editor with sign + print.
2. Nurse station: ward patient list with due tasks, vitals entry and charts (Recharts), intake / output, nursing notes, handover.
3. MAR screen: time-grid per patient; scan wristband then drug (ScanInput); administer / hold / refuse with reason; overdue highlighted.

Tests: MAR scan flow (RTL); Playwright: order a drug, MAR shows doses, nurse administers by scan, discharge summary signed and printed.

Acceptance:
- A nurse records a dose with scanning in under 20 seconds; tablets supported (ward use).

Next: A13.
```

## A13 · M05 IP pharmacy, indents, NDPS registers

Repo: API · Depends on: A12, A08

```text
Step A13 · M05 Inpatient pharmacy API. Read the IP parts of docs/specs/M05.md.

Do:
1. IP worklist from medication orders: STAT, new orders, daily cart fill; pharmacist verification (interaction / allergy warnings
   shown, approve / query the doctor).
2. Dispense to ward with FEFO batches; charges to the patient's IP account (billing addCharge, idempotent); ward receive by scan.
3. Ward indents (floor stock) and sub-stores (ward, OT, ICU, ER) with transfers from the main store; ward stock ledger.
4. Returns: ward returns and discharge returns with credit to the bill; "pharmacy returns cleared" flag for discharge (A11).
5. Controlled drugs: Schedule H1 / X and NDPS registers with running balance, double sign for NDPS issue and wastage.

Tests: STAT queue ordering; returns credit the bill exactly once; register balance equals stock; transfer posts both stores.

Acceptance:
- docs/checklists/M05-ip.md; "API ready for web" updated.

Next: W12.
```

## W12 · M05 IP pharmacy + sub-store screens

Repo: WEB · Depends on: A13, W07, W11

```text
Step W12 · IP pharmacy screens. First run the handoff prompt.

Do: IP worklist with verification, dispense screen with batch scan and labels, ward receive, indent create / approve / issue,
sub-store stock and transfers, returns, H1 / X / NDPS registers (view, print).

Tests: Playwright: medication order, pharmacist verifies, dispense, ward receives, return credited.

Acceptance:
- STAT order visible to pharmacy within seconds of ordering (polling); no dispense without verification.

Next: A14.
```

## A14 · M08 IP billing API

Repo: API · Depends on: A11, A07, A13

```text
Step A14 · M08 Inpatient billing API. Read the IP parts of docs/specs/M08.md.

Do:
1. IP account per admission: deposits and deposit receipts, running bill, interim bills.
2. Automatic charges: bed / nursing / doctor visit charges by a daily job (idempotent per bed per day; tariff by bed category and
   payer), plus all addCharge events from pharmacy, lab, radiology, OT, procedures.
3. Packages: package master with inclusions, exclusions, limits and stay days; package applied at admission; extra items outside.
4. Discharge billing: final bill, deposit adjustment, refund of excess, discount approvals, credit notes;
   "billing cleared" flag for discharge (A11).
5. Corporate / credit patients: payer master, credit limit, bills to company, outstanding.

Tests: daily charge job never double-charges; package inclusion / exclusion math; final bill equals sum of charges minus
adjustments; refund cannot exceed deposits.

Acceptance:
- docs/checklists/M08-ip.md; "API ready for web" updated.

Next: W13.
```

## W13 · M08 IP billing screens

Repo: WEB · Depends on: A14, W10

```text
Step W13 · IP billing screens. First run the handoff prompt.

Do: IP account view (charges by day / department, deposits, balance), deposit collection, interim bill print, package
assignment, discharge billing desk (checklist, final bill, refund), corporate bills and outstanding list.

Tests: Playwright: admit, deposit, charges appear daily, discharge bill, refund, discharge allowed.

Acceptance:
- Cash discharge bill ready in under 30 minutes after clearance; every number traceable to charge lines.

Next: A15.
```

## A15 · Insurance / TPA / PM-JAY / CGHS API

Repo: API · Depends on: A14

```text
Step A15 · Insurance and government schemes API. Read the insurance parts of docs/specs/M08.md. Confirm current rules with the
client's insurance desk (room-rent caps, scheme packages and portals change).

Do:
1. Masters: insurers, TPAs, corporate panels, schemes (PM-JAY, CGHS, ECHS, state schemes) with package rates.
2. Policy capture at admission; eligibility notes; room-rent cap rule with proportionate deduction shown in the estimate.
3. Pre-authorisation workflow: request, documents (files), query, approval amount, enhancement requests, status history.
4. Claim: final bill split into payer share and patient share; claim submission pack (bill, discharge summary, reports) as a
   document bundle; claim status, settlement entry (UTR, TDS, deductions), denial and appeal, AR ageing.
5. NHCX / scheme portal integration only as adapters to be added later (record numbers manually for now).

Tests: split bill math with caps and co-pay; pre-auth status transitions; settlement reconciles the claim.

Acceptance:
- docs/checklists/M08-insurance.md; "API ready for web" updated.

Next: W14.
```

## W14 · Insurance desk screens

Repo: WEB · Depends on: A15, W13

```text
Step W14 · Insurance desk screens. First run the handoff prompt.

Do: policy capture in admission, pre-auth tracker (board by status, documents, enhancements), claim screen with split bill and
document pack download, settlement entry, denials, AR ageing report.

Acceptance:
- A cashless admission can be followed from pre-auth to settlement in the app.

Next: D02.
```

<!-- Phase 4 → Diagnostics -->

## D02 · Production server + on-site gateway

Repo: OPS · Depends on: G1 · Lab / radiology se pehle zaroori

```text
Step D02 · Production server and the on-site gateway (needed for lab machines and PACS, which live on the hospital LAN).

Do:
1. Production API + DB on an India-region VPS (or a hospital server): Docker compose with hms-api (node server.ts), Postgres 16,
   Caddy (HTTPS); lib/jobs.ts switched to pg-boss; nightly pgBackRest / pg_dump to R2; restore drill.
   (Vercel + Neon stay for development and previews.)
2. On-site gateway PC at the hospital (Ubuntu): Docker compose with Orthanc (PACS, DICOM storage on local disk with backup)
   and hms-gateway (new repo in the workspace: Node 22 + TypeScript TCP service for HL7 v2 / ASTM analyzers) that forwards
   to the API over HTTPS with a service token and queues messages when the internet is down.
3. VPN or secure tunnel between the gateway and the API; firewall rules; monitoring (uptime checks, disk space alerts).
4. Move the production data from Neon if it is already live (pg_dump / restore, switch the web rewrite).
5. docs/ops: server setup, backup / restore, gateway setup, what to do when internet fails.

Acceptance:
- Production runs on the VPS; gateway reachable; a test DICOM image stored in Orthanc; a test HL7 message reaches the API;
  restore drill time recorded.

Next: A16.
```

## A16 · M06 Lab (LIS) API

Repo: API · Depends on: A09, A07

```text
Step A16 · M06 Laboratory API. Read docs/specs/M06.md.

Do (src/modules/lab):
1. Masters: tests and panels (sample type, container, method, unit, TAT), reference ranges by age / sex, critical limits,
   test rates linked to billing services.
2. Orders from OPD / IPD / ER (EMR orders) and walk-in; billing link (charge on order or on collection per setting).
3. Sample collection: sample ID from numbering, barcode labels, collection time and person; receipt in lab; rejection with reason
   and recollection.
4. Worklists by department; result entry (numeric, text, options, formula tests); auto flags H / L / critical; delta check
   against the previous result; technician verify; pathologist authorise (e-sign); amended reports keep versions.
5. Critical value call log (who was informed, when, read-back) required before release.
6. Report PDF (NABL style: method, units, ranges, signatures), report delivery to EMR and patient portal later.
7. QC: IQC entry with Levey-Jennings data and Westgard rules; failed QC blocks release for that test.

Tests: range selection by age / sex; critical flag requires call log; QC lock; amendment versioning; TAT computed.

Acceptance:
- docs/checklists/M06.md; "API ready for web" updated.

Next: W15.
```

## W15 · M06 Lab screens

Repo: WEB · Depends on: A16, W08

```text
Step W15 · Lab screens. First run the handoff prompt. Read the M06 wireframes.

Do: sample collection desk (label print), lab receipt / rejection, department worklists, result entry grid (keyboard fast,
flags inline, previous result shown), verify / authorise queues, critical call dialog, report print / reprint, QC entry with
Levey-Jennings chart (Recharts), test and range masters.

Tests: Playwright: order from doctor screen, collect, enter result, authorise, report visible in EMR.

Acceptance:
- Routine CBC result entry under 1 minute; critical results cannot be released without a call log.

Next: A17.
```

## A17 · Lab machines interface + microbiology

Repo: ALL · Depends on: A16, D02

```text
Step A17 · Analyzer interfacing and microbiology (hms-gateway + hms-api + hms-web).

Do:
1. hms-gateway: per-analyzer channel config (TCP / serial-over-IP, HL7 v2 or ASTM), parser, test code mapping, store-and-forward
   queue, message log; start with the client's 2 busiest analyzers.
2. hms-api: endpoint for instrument results (service token), maps to pending samples, auto-fills results for verification;
   auto-verification rules (within range, no delta failure, QC passed) as an option per test.
3. Microbiology: culture stages (received, plated, growth / no growth), organism identification, antibiotic sensitivity (AST)
   panels, preliminary and final reports, MDRO alert to infection control.
4. hms-web: instrument message log, mapping screen, micro worklist and AST entry.

Acceptance:
- Results from the 2 analyzers arrive automatically against the right sample; a culture report goes preliminary to final.

Next: A18.
```

## A18 · M07 Radiology RIS + PACS (Orthanc)

Repo: API · Depends on: A09, A07, D02

```text
Step A18 · M07 Radiology API. Read docs/specs/M07.md.

Do (src/modules/radiology):
1. Masters: modalities (X-ray, CT, MRI, USG, mammography), rooms, procedures with prep instructions and rates.
2. Orders and scheduling by modality / room; patient preparation and safety checklists (MRI implants, contrast allergy and
   kidney function, pregnancy).
3. PCPNDT: for pregnant USG, Form F must be complete before the study can start (hard block); no field anywhere stores or
   shows foetal sex; Form F register.
4. Orthanc integration (via the gateway): DICOM Modality Worklist entries from orders, study status when images arrive,
   study link to the OHIF viewer.
5. Reporting: radiologist worklist, templates (structured), draft, sign (e-sign), addenda; critical finding communication log;
   report PDF to EMR.

Tests: Form F gate; worklist entry created per order; signed report immutable; critical finding requires a log entry.

Acceptance:
- docs/checklists/M07.md; "API ready for web" updated.

Next: W16.
```

## W16 · M07 Radiology screens + viewer link

Repo: WEB · Depends on: A18, W15

```text
Step W16 · Radiology screens. First run the handoff prompt. Read the M07 wireframes.

Do: radiology front desk (schedule, prep instructions print), technician queue (checklists, Form F screen, start / complete),
radiologist worklist with "Open images" (OHIF link) and report editor with templates, report print, Form F register.

Tests: Playwright: order X-ray, schedule, complete, report signed, visible in EMR; USG for a pregnant patient blocked until Form F.

Acceptance:
- Reports reach the doctor's screen right after signing; PCPNDT gate cannot be bypassed from the UI.

Next: A19.
```

<!-- Phase 5 → Emergency, OT, ICU -->

## A19 · M09 Emergency (ER) API

Repo: API · Depends on: A05, A07, A12

```text
Step A19 · M09 Emergency API. Read the ER parts of docs/specs/M09.md.

Do: quick / unknown-patient registration (temporary name, merge later); triage (ESI levels 1-5 with vitals) and re-triage;
ER bed board and track board; ER doctor notes and orders (reuse EMR); codes (code blue, stroke, STEMI, trauma) with activation
log; MLC register (MLC number from numbering, police intimation details, injury details, body-chart notes) as per spec;
disposition (admit, discharge, refer, LAMA, death) with handover to IPD; ER billing (emergency charges, deposit can wait).

Tests: unknown patient merge; triage time recorded; MLC number gapless; disposition to admission creates the IPD admission.

Acceptance:
- docs/checklists/M09-er.md; "API ready for web" updated.

Next: W17.
```

## W17 · M09 ER screens

Repo: WEB · Depends on: A19, W11

```text
Step W17 · ER screens. First run the handoff prompt.

Do: ER registration (3 fields to start), triage screen, ER track board (TV mode too), ER patient workspace (notes, orders,
vitals), code activation button, MLC form + print, disposition dialog.

Acceptance:
- Unknown patient registered and triaged in under 2 minutes; track board readable on a TV.

Next: A20.
```

## A20 · M09 Operation theatre API

Repo: API · Depends on: A12, A13, A14

```text
Step A20 · M09 OT API. Read the OT parts of docs/specs/M09.md.

Do: OT rooms and schedule (surgeon, anaesthetist, procedure, duration, equipment); pre-anaesthesia check (PAC); pre-op checklist;
WHO surgical safety checklist (sign-in, time-out, sign-out) as hard gates (incision time cannot be recorded before time-out);
anaesthesia record (drugs, vitals, events); intra-op notes; swab / instrument counts (mismatch blocks sign-out); implants by
barcode with batch (charges to billing, consignment stock); OT pharmacy consumption from the OT sub-store; PACU recovery and
transfer; OT charges (surgeon, anaesthetist, OT time) to billing.

Tests: checklist gates; count mismatch block; implant charge exactly once.

Acceptance:
- docs/checklists/M09-ot.md; "API ready for web" updated.

Next: W18.
```

## W18 · M09 OT screens

Repo: WEB · Depends on: A20, W17

```text
Step W18 · OT screens. First run the handoff prompt.

Do: OT schedule calendar (rooms x time), PAC form, pre-op checklist, WHO checklist screens (large buttons, tablet friendly),
anaesthesia record, counts, implant scan, OT notes, PACU board.

Acceptance:
- The WHO checklist can be completed on a tablet in the OT; gates enforced in the UI and the API.

Next: A21.
```

## A21 · M09 ICU API

Repo: API · Depends on: A12, A19

```text
Step A21 · M09 ICU API. Read the ICU parts of docs/specs/M09.md.

Do: ICU bed board; hourly flowsheet (vitals, ventilator settings, infusions, intake / output, GCS); scores (SOFA, GCS, APACHE II
optional) computed from entered data; daily goals and bundle checklists (VAP, CLABSI, CAUTI); alerts by thresholds (escalation
to doctor); ICU transfer in / out; family update log. Device data import (monitors / ventilators) is an optional later adapter
through hms-gateway; manual entry first.

Tests: score calculations against spec examples; threshold alerts; bundle compliance report.

Acceptance:
- docs/checklists/M09-icu.md; "API ready for web" updated.

Next: W19.
```

## W19 · M09 ICU screens

Repo: WEB · Depends on: A21, W11

```text
Step W19 · ICU screens. First run the handoff prompt.

Do: ICU board, flowsheet grid (hours x parameters, fast entry), trend charts, scores panel, daily goals and bundles, alerts list.

Acceptance:
- Hourly flowsheet entry for one patient in under 1 minute; trends visible at a glance.

Next: A22.
```

<!-- Phase 6 → Back office -->

## A22 · M11 Procurement, inventory, assets API

Repo: API · Depends on: A08

```text
Step A22 · M11 Procurement, general inventory and assets API. Read docs/specs/M11.md.

Do:
1. Vendors (GSTIN, PAN, MSME flag, bank details), rate contracts; non-drug items (consumables, linen, stationery) in the shared item master.
2. Purchase requisition (PR) with approval matrix by amount / category; RFQ with quotes comparison; purchase order with versions;
   GRN with quality check; 3-way match (PO, GRN, invoice) before payment approval; vendor returns; MSME payment due dates.
3. Department sub-stores, indents and issues, consumption; reorder and expiry reports.
4. Assets / biomedical: asset register with QR tags, warranty / AMC, preventive maintenance (PPM) and calibration schedules,
   breakdown tickets, uptime report.

Tests: approval matrix routing; 3-way match mismatch blocks approval; PPM schedule generation.

Acceptance:
- docs/checklists/M11.md; "API ready for web" updated.

Next: W20.
```

## W20 · M11 Procurement + assets screens

Repo: WEB · Depends on: A22, W07

```text
Step W20 · Procurement and assets screens. First run the handoff prompt.

Do: vendors, PR create / approve inbox, RFQ comparison, PO with print, GRN, invoice matching, sub-store indents, asset register
with QR label print, PPM calendar, breakdown tickets.

Acceptance:
- PR to PO to GRN to matched invoice works end to end in Playwright.

Next: A23.
```

## A23 · M10 HR core API

Repo: API · Depends on: A03

```text
Step A23 · M10 HR API. Read docs/specs/M10.md.

Do: employee master (personal, job, department, grade, documents); joining creates / links the login user (A03); doctor and nurse
credentials (council registration with expiry; expiry suspends clinical privileges automatically); privileging per doctor;
shift masters and roster with rule checks (rest hours, max nights); attendance import (biometric CSV / API) with regularisation;
leave types, balances and approvals; exit process (disables login).

Tests: credential expiry suspends privileges; roster rule violations flagged; leave balance math.

Acceptance:
- docs/checklists/M10-hr.md; "API ready for web" updated.

Next: W21.
```

## W21 · M10 HR screens

Repo: WEB · Depends on: A23, W02

```text
Step W21 · HR screens. First run the handoff prompt.

Do: employee directory and profile, joining wizard, credentials with expiry alerts, roster planner (drag / fill week grid with
rule warnings), attendance view and regularisation, leave apply / approve, self-service page for staff (my roster, leave, payslips later).

Acceptance:
- A ward roster for a month can be built and published with rule warnings visible.

Next: A24.
```

## A24 · M10 Payroll API

Repo: API · Depends on: A23

```text
Step A24 · M10 Payroll API. Read the payroll parts of docs/specs/M10.md. Statutory rules change: keep every rate and slab in
settings and confirm them with the client's CA before go-live.

Do: salary structures (components as configuration with formulas), monthly payroll run from attendance and leave (lock the period),
arrears, deductions and loans, maker-checker approval, payslips (PDF), bank transfer file, statutory outputs (PF ECR, ESI, PT,
TDS working and Form 16 data), doctor payouts (fee-for-service from billing data) with statements.

Tests: payroll math against worked examples; period lock; maker cannot approve own run; payout equals billing data for a sample month.

Acceptance:
- docs/checklists/M10-payroll.md; a 2-month parallel run plan written for go-live; "API ready for web" updated.

Next: W22.
```

## W22 · M10 Payroll screens

Repo: WEB · Depends on: A24, W21

```text
Step W22 · Payroll screens. First run the handoff prompt.

Do: salary structure editor, payroll run wizard (attendance check, preview, approve), payslip view / print, statutory reports
download, doctor payout statements, staff self-service payslips.

Acceptance:
- A full payroll run for the demo hospital completes with maker-checker in the UI.

Next: A10.
```

<!-- Phase 7 → Analytics, ABDM, portal, SMS -->

## A10 · M12 Reports, MIS, NABH indicators API

Repo: API · Depends on: A07, A08, A14, A16, A18, A22

```text
Step A10 · M12 Reports, MIS and quality indicators API (read-only module src/modules/reports, permissions reports.*).
Read docs/specs/M12.md.

Do:
1. Operational reports for every module: collections and refunds, OPD / IPD census, bed occupancy and ALOS, revenue by department /
   doctor / service, pharmacy sales and margin, near-expiry value, lab and radiology TAT, OT utilisation, insurance AR ageing,
   procurement spend, HR headcount and attendance.
2. Daily MIS for management (yesterday vs same day last week / month), PDF + CSV.
3. NABH quality indicators computed from module data (with definitions in one metric catalog), manual-entry indicators where
   needed, monthly trend; statutory reports data (birth / death, notifiable diseases, PCPNDT Form F summary).
4. SQL views or parameterised $queryRaw only; indexes; each report under 2 s on one year of data for a 100-bed hospital.

Tests: reconciliation tests (report totals equal source tables) for collections, census and pharmacy.

Acceptance:
- docs/checklists/M12.md; "API ready for web" updated.

Next: W09.
```

## W09 · M12 Reports + management dashboards

Repo: WEB · Depends on: A10, W06

```text
Step W09 · Reports and dashboards. First run the handoff prompt.

Do: report catalogue with filters (date presets, department, doctor), tables with totals, Recharts charts, CSV / PDF; management
home (today's key numbers with yesterday comparison); department dashboards (each HOD sees own department); NABH indicators page
with monthly trend and manual-entry forms.

Acceptance:
- Numbers match the API; HOD sees only own department; works on a tablet.

Next: A25.
```

## A25 · ABDM: ABHA + health record sharing API

Repo: API · Depends on: A05, A09, A16 · ABDM sandbox registration pehle

```text
Step A25 · ABDM integration API. First register on the ABDM sandbox and follow its current documentation (APIs change; do not guess).

Do: one module src/modules/abdm with an adapter for gateway calls; ABHA verification / creation and linking to the patient (M01);
scan-and-share token queue for OPD; HIP: care contexts for visits, lab reports and discharge summaries as FHIR bundles, consent
handling and data push; consent and share audit.

Acceptance:
- Sandbox flows pass for ABHA link and record sharing; ready to apply for the next ABDM certification stage.

Next: W23.
```

## W23 · ABDM screens

Repo: WEB · Depends on: A25, W04

```text
Step W23 · ABDM screens. First run the handoff prompt.

Do: ABHA verify / create / link in registration and patient profile, scan-and-share queue at the OPD desk, consent and sharing log.

Acceptance:
- A patient's ABHA can be linked in under 1 minute at the counter.

Next: N01.
```

## N01 · Public website + patient portal (Next.js)

Repo: SITE · Depends on: A06, A16, A10

```text
Step N01 · Public website and patient portal (new repo hms-site inside the workspace; Next.js).

Do:
1. Website: Home, Doctors (from the API), Departments, Contact, Privacy policy; appointment request with Cloudflare Turnstile;
   SEO metadata, sitemap, fast on mobile, en / hi.
2. Patient portal (PWA, mobile-first): login with mobile OTP (via the notification module once A26 is live; dev uses console OTP),
   my appointments (book / cancel), my reports (lab, radiology PDFs), my bills and receipts, prescriptions, ABHA link status.
3. hms-api: public endpoints (rate-limited) and patient-portal endpoints with a separate patient token scope.
   hms-web: front-desk list to confirm website appointment requests.

Acceptance:
- Lighthouse performance and SEO at least 90 on mobile; a patient sees their report and bill after OTP login.

Next: A26.
```

## A26 · SMS, WhatsApp, email (MSG91 + Resend)

Repo: API · Depends on: A06, A07 · DLT registration 4-6 hafte pehle shuru karo

```text
Step A26 · SMS, WhatsApp and email notifications. SMS needs DLT registration (entity + templates), which takes weeks; start it
about a month before this step.

Do (hms-api, small hms-web admin page):
1. lib/notify.ts adapters: MSG91 SMS with DLT template IDs, MSG91 WhatsApp templates, Resend email; NotificationLog
   (to, channel, template, status, providerId, error, attempts); delivery webhook.
2. Jobs with retries (pg-boss on the production server); dedupe key so one event never sends twice; quiet hours; opt-out.
3. Templates: registration with UHID, appointment confirmation and reminder, portal OTP, bill / receipt link, report ready,
   discharge summary link, pre-auth status for insurance patients.
4. hms-web: notification log with resend.

Acceptance:
- Test messages delivered on all channels; failures retried and logged; no duplicates.

Next: Q01.
```

<!-- Phase 8 → Go-live -->

## Q01 · Hardening, full regression, UAT

Repo: ALL · Depends on: W09, W23, N01, A26, W14, W16, A17, W18, W19, W20, W22, W12

```text
Step Q01 · Hardening and testing before go-live. Work through this with me:
1. Security: helmet, CORS, rate limits, auth edge cases, a test that fails if any route lacks requirePermission (or a public mark),
   pnpm audit in every repo, secrets only in server env; an external penetration test if the client can afford it.
2. Data safety: backup + restore drill on the production server; audit trail review; no hard deletes (search the code).
3. Performance: one year of seeded data for the client's bed count; key screens and APIs under 1 s; daily jobs within their window.
4. Full Playwright regression: OPD day, admission to discharge (with insurance), ER to ICU, OT case, lab and radiology, pharmacy,
   procurement, payroll run, reports.
5. UAT pack per department (Hindi / English) from the specs' test cases; bug list with severity.
6. Training: quick guide per role; super-user list per department.

Acceptance:
- No open P1 / P2 bugs; UAT signed by every department head; restore drill time recorded.
```

## G2 · Go-live: full HMS (v1.0.0)

Repo: ALL · Depends on: Q01

```text
Step G2 · Go-live at the client hospital with all modules. Help me prepare and run:
1. Data load with validation and reconciliation reports: masters (departments, doctors, services, tariffs, packages, beds, items,
   vendors, employees, salary structures), opening stock, admitted patients with running bills, outstanding insurance claims,
   opening balances.
2. Hardware: printers (80 mm, A4, label), barcode scanners, wristband printer, TV displays, tablets for wards / OT, gateway PC,
   analyzers and modalities connected; backup internet line.
3. Cutover plan: go-live date and order (big-bang or department-wise), paper forms as fallback, contact list, war-room for week 1,
   payroll parallel run for 2 months.
4. Go-live checklist (pass / fail) and a hypercare log for the first 4 weeks.

Done when: the hospital runs full days across all departments on the HMS, day-end collection and stock match, and PROGRESS.md
marks v1.0.0 in all repos.
```
