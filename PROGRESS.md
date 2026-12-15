# PROGRESS (workspace root): one log for hms-api + hms-web; the agent updates it every session

Step statuses live in docs/build-plan/steps.json (node scripts/plan.mjs). This file holds what the statuses can't:
what was delivered, endpoints ready for the web app, decisions, open questions and notes for the next session.

## Now
- Current step: none (W10 done 15-12-2026)
- Next ready: A12 (and any other ready step in `node scripts/plan.mjs`); D01 deferred (developer: not deploying for now).
- Blocked: none

## Done log (newest first)
| Date | Step | Repo | What was delivered | Commit |
|------|------|------|--------------------|--------|
| 15-12-2026 | W10 | hms-web | M03 IPD screens (lint, typecheck, vitest 190/190 incl. 11 IPD tests, build OK; Playwright e2e/ipd.spec.ts on dev passed: ward + 2 beds made in Admin → patient registered → request → admit (well under 5 min) → bed transfer with SBAR + handover ticks → discharge advice → checklist cleared → normal discharge → housekeeping Start / Ready → bed free on the board; 120 mocked beds fit one 1920×1080 screen): shared IPD tab bar, IPD menu live; `/ipd` bed board (block / ward / category / status / ward-gender filters, per-category summary with "free soon", waitlist counts, colour + pattern legend, compact ward grids, bed sheet: admit here, block / unblock, start cleaning / ready; poll 15 s); `/ipd/admit` desk (waitlist, new request with estimate + deposit to ask, top-5 suggestions or manual ward / free bed with gender-rule hint and override reason, admit / hold bed / cancel, BED_NOT_AVAILABLE offers the API's next beds, A5 admission slip with deposit + barcode wristband); `/ipd/admissions/:id` (EDD, change doctor, transfer request / accept / complete with handover, away / back, discharge advice + checklist clearances, discharge by type NORMAL / REFERRED / LAMA / DAMA / ABSCONDED / EXPIRED, attendant / visitor passes issue / print / revoke, consent and form upload); `/ipd/admissions` list, `/ipd/transfers`, `/ipd/discharges` cockpit (oldest highlighted, Discharge locked while mandatory items pend), `/ipd/housekeeping` (timers, terminal badge, overdue); Admin Wards / Rooms / Beds (edit with `ipd.master.manage`); axios sends a Blob's own Content-Type (consent JPEG / PNG); en + hi | 66295d5..7a687fb |
| 15-12-2026 | A11 | hms-api | M03 IPD admission & beds API (close-out: lint, typecheck, full suite 372/372 in 37.4 min; during the step ipd + touched modules 120/120, then ipd 21/21 and openapi with the doctor transfer; ipd rules 10 pure tests): ipd tables (wards with block / floor / gender rule / acceptance, rooms, beds, append-only bed status log, requests, reservations, admissions, bed timeline, transfers, passes, append-only gate log, discharge checklist, documents) with partial unique indexes (one patient per bed, one active admission per patient, one open request, one active reservation per bed, one open transfer) and a CHECK on bed occupancy; bed state machine (409 INVALID_STATE); bed board with summary, waitlist counts, overdue cleaning / absence flags; requests → waitlist order → top-5 bed suggestions → reservation (lazy expiry after `ipd.reservationHoldHours`); admit with row locks (`IP/2026-27/000001`; concurrent double allocation → one 201, one 409 BED_NOT_AVAILABLE + suggestions; 423 BED_BLOCKED; 422 GENDER_RULE unless `ipd.gender.override` + reason); transfers (`TRF/…`) with ICU acceptance or override, SBAR handover, upgrade consent; doctor transfer; temporary absence; attendant / visitor passes with signed QR, limit per ward type, gate scans logged, ICU visiting hours; discharge advice → clearances (settings checklist, TPA for non-cash) → NORMAL / REFERRED / LAMA / DAMA (form + witness) / ABSCONDED / EXPIRED (patient deceased, terminal cleaning); consent / form upload (raw PDF / JPEG / PNG); 10 new `ipd.*` permissions + role defaults, 7 `ipd.*` settings; docs/checklists/M03.md; migration ipd_admission_beds and `pnpm db:seed` applied on dev | 83011f2..40744e9 |
| 14-12-2026 | W08 | hms-web | OPD consultation screen `/opd/consult/:visitId` (emr.view), opened from the doctor desk ("Open consultation" starts a called patient first): patient strip with red alerts, vitals card (out-of-range confirm), past visits with Repeat Rx, note with complaint chips / note templates (fill empty boxes only) / Hindi advice phrases / follow-up +3/+7/+15/+30, prescription grid (drug search with generic fallback, frequency chips, timing, days, route, en + hi instructions with Hindi words, Enter → next box, favourites = RX_SET templates, amber allergy / duplicate warnings, per-line API errors); autosave every 20 s + tab draft in sessionStorage (restored after refresh); Sign & print (Ctrl+Enter: full check, save, warnings confirm, sign note + Rx, A5 / A4 PDF per user); read-only after sign with addenda; Complete / Complete & next. lint, typecheck, vitest 179/179, build OK; Playwright e2e/emr.spec.ts passed (1.6 min incl. registration; consultation < 2 min) | 685b614..66295d5 |
| 14-12-2026 | A09 (W08 handoff) | hms-api | Gaps for W08 (emr + openapi tests 20/20): GET /emr/drugs (drug search for doctors without stock.view), `?size=A5\|A4` on the prescription PDF | e7172cb |
| 14-12-2026 | A09 | hms-api | M04 basic OPD EMR API (emr + openapi + numbering tests 23/23 in 4.6 min; emr rules 10 pure tests): emr tables (vitals, consult notes, append-only addenda, prescriptions + lines, templates) with triggers that lock signed notes / prescriptions / Rx lines; vitals by nurse or doctor (BMI, 422 VITALS_OUT_OF_RANGE unless confirmed); draft note → sign (visit's doctor or new `emr.sign.any`; 403 NOT_VISITS_DOCTOR, 422 NOTE_INCOMPLETE, 409 NOTE_LOCKED) → addenda with reason; draft prescription (item master or free-text generic, 1-0-1 / OD / BD / SOS parsed, timing, days, route, en + hi instructions) with allergy (banner alerts + `emr.allergyClasses` groups) and duplicate warnings that never block → sign with `RX/2026-27/000001` (409 RX_LOCKED); A5 prescription PDF (doctor reg. no., Hindi dose words and instructions, advice, follow-up); visit summary, patient history; each doctor's note templates and Rx sets; DOCTOR no longer gets `emr.*`; lib/pdf prints ½ / ° in Hindi text; docs/checklists/M04.md; migration emr_opd and `pnpm db:seed` applied on dev | 0ba42d6..f125769 |
| 14-12-2026 | A09 | workspace | docs/specs/M04.md written from the M04 spec artifact | a2cbaa9 |
| 14-12-2026 | W07 | hms-web | M05 medical store screens (165 Vitest tests; Playwright pharmacy flow on dev: GRN by barcode → stock → 3-item sale scanned and paid in 27.9 s → bill → stock reduced): /stock/items and /stock/suppliers on the shared master page (own manage permission); /stock/grns keyboard grid (Enter cell to cell, scanned barcode looked up exactly, expiry MM/YY, API line errors in their cells), totals from the saved draft checked against the supplier invoice total (± ₹1 round-off) before finalize; /stock tabs (current stock by batch, near expiry 30/60/90 with value, expired, reorder, ledger per item) with adjust / return to supplier / write-off; /pharmacy counter (scan adds or +1, FEFO batch / expiry / MRP and totals from the quote, walk-in or patient, prescriber for Schedule H / H1, price below MRP with pharmacy.discount, dosage per line with Hindi quick words, F2 sells with one Idempotency-Key, payment in the pharmacist's shift, bill printed 80 mm / A5 via react-to-print with the dosage line); /pharmacy/sales (date, status, bill no., day summary) and sale detail (reprint, cancel unpaid, return paid within the window); /pharmacy/h1-register with A4 print; test waits 3 s / 15 s per test; en + hi | 6341447..91232fc |
| 14-12-2026 | A08 (W07 handoff) | hms-api | Gaps for W07 (pharmacy + openapi tests 23/23): POST /pharmacy/sales/quote (the sale's checks and FEFO batches with the bill totals; writes nothing; needsRx), optional `dosage` per sale line (stored, returned), `invoiceNo` filter on GET /pharmacy/sales; migration pharmacy_dosage (applied on dev) | d85abbb |
| 14-12-2026 | A08 | hms-api | M05 medical store + stock API (full suite 315/315 in 23.8 min; pharmacy 14, stock 10, new rules 13): stock tables (items, suppliers, main store, batches, balances with CHECK qty >= 0, append-only ledger with balance after, GRNs, purchase returns) and pharmacy tables (sales, sale returns, append-only H1 register); `moveStock` as the only writer (conditional decrement: two sales of the last unit → one 201, one 409); GRN draft → finalize (qty + free, 422 SHORT_EXPIRY / MRP_BELOW_RATE / BATCH_DETAILS_DIFFER, 409 DUPLICATE_SUPPLIER_INVOICE, `GRN/…`); purchase return (`PRT/…`), adjustments, expiry write-off; barcode / code lookup; FEFO; one-step sale (Idempotency-Key; patient or walk-in name + mobile; 422 BATCH_MISMATCH / BATCH_EXPIRED / PRICE_ABOVE_MRP / DISCOUNT_ABOVE_LIMIT / SCHEDULE_RX_REQUIRED / SCHEDULE_X_NOT_SUPPORTED) making a FINAL pharmacy bill `PH/26-27/0000001` with GST worked back out of MRP; cancel unpaid (credit note), return paid within 7 days (RETURN credit note + refund requests); reports (stock by item / batch, near expiry, expired, reorder, ledger, H1 register, daily sales); billing: walk-in bills, tax-inclusive lines, partial credit notes; PHARMACIST gets billing.view / billing.collect / stock.master; docs/checklists/M05.md | 418e1eb..b4c97f2 |
| 13-12-2026 | A08 | workspace | docs/specs/M05.md written from the M05 spec artifact | e9c67e3 |
| 13-12-2026 | W06 | hms-web | M08 OP billing screens (152 Vitest tests, Playwright billing flow on dev: bill + payment + receipt 15.8 s, double click = one payment): /billing counter (patient picker, open charges ticked → draft, rate-list service picker, qty edit, line + bill discounts with "send for approval" on 403 APPROVAL_LIMIT, live totals from the API, finalize, split payments with one Idempotency-Key per payment kept for retries, UPI reference / card last 4, receipt and bill printed from the API PDFs, open-shift banner); /billing/bills (date, status, mode, cashier filters in the URL) and /billing/bills/:id (lines, payments, refunds with ask / approve / reject / pay out, credit note, cancel with ReasonDialog, audit trail with names); /billing/shift (open, live expected per mode, close with a cash-count helper, difference needs a reason; approved refunds paid out here); /billing/approvals (discounts, refunds, shift differences); patient Bills tab; en + hi | c2f7402..f0944cb |
| 13-12-2026 | A07 (W06 handoff) | hms-api | Billing gaps for W06 (billing + users + openapi tests 54/54): line discounts with the bill share (`lineDiscount`, request keeps the split), qty change on rate-list lines (PATCH, 422 LINE_QTY_FIXED), bills list filters from / to / mode / cashierId, GET /billing/cashiers, GET /billing/invoices/{id}/audit, GET /users/names; migration billing_line_discounts (applied on dev) | 1df4f88..e801c0b |
| 13-12-2026 | A07 | hms-api | M08 OP billing API (271 tests; billing 18 + rules 12): billing tables (charges, invoices, lines, discount requests, cashier shifts, payments, refunds, credit notes) with hand-written CHECKs and a trigger that freezes the lines of a non-draft bill; `addCharge` (unique source + reference; OPD check-in / walk-in add the consultation fee in the same transaction); draft bills from open charges and rate-list services, add / remove lines; discount within the role limit (`billing.discountLimitBp`) or a pending request decided by another user (`billing.discount.approve`); finalize with gapless `OP/26-27/0000001`; payments with Idempotency-Key, open shift, partial, 422 PAYMENT_EXCEEDS_DUE, 422 CASH_LIMIT_269ST (per bill and per patient per day); two-person refunds paid out from a shift (`RF/…`); cancel (final bill only when fully refunded → credit note `CN/…`, charges reopen); cashier shifts with expected vs counted per mode, a difference needs a reason and approval (`billing.shift.approve`); bill (A4) and receipt (A4 / A5 / 80 mm) PDFs with Noto Sans + Noto Sans Devanagari (Hindi names, ₹; patient card too); short-year numbering option; CASH payer type in the seed; docs/checklists/M08.md | 7cbfe5c..fb65880 |
| 13-12-2026 | A07 | workspace | docs/specs/M08.md written from the M08 spec artifact | d89dc08 |
| 11-12-2026 | W05 | hms-web | M02 OPD screens (143 Vitest tests, Playwright OPD flow on dev): /opd front desk (patient picker, doctor + date strip + slot grid, F4 book with Idempotency-Key, SLOT_TAKEN shows next free times, day list with F6 check-in / reschedule / cancel with reason, walk-in, priority flags, 80 mm token slip); /opd/board (column per doctor, 10 s); /opd/desk (my-doctor or picker, F9 call next, start / complete / no-show, 5 s); /display TV outside sign-in (set-up link saved on the TV, English + Hindi, tokens only, 5 s polling, sizes follow the screen and doctor count); /opd/schedules and /opd/displays admin; patient Visits tab; Book OPD from registration; en + hi. Deferred: real-TV readability check (#17) | ec25197..dd1d66f |
| 11-12-2026 | W05 | hms-api | Asked for by W05 ("go W05, add 1–3 in the API first"): POST /opd/visits/{id}/no-show, GET /opd/visits?patientId=, GET /opd/my-doctor (masters doctorForUser), with tests (OPD + openapi 45/45) | 995dc38 |
| 11-12-2026 | A06 | hms-api | M02 OPD appointments and token queue API (236 tests; OPD 37): opd tables (weekly schedules, leave / extra sessions, appointments, visits, token counters, display devices) with partial unique indexes (Prisma `partialIndexes` preview) and hand-written CHECKs; slot grid worked out on request (FREE / BOOKED / BLOCKED / PAST / FULL); book (Idempotency-Key; 409 SLOT_TAKEN with nextFree, DUPLICATE_APPOINTMENT, SESSION_FULL), reschedule, cancel with reason, check-in and walk-in with gapless tokens per doctor per token day (`T-007`, reset at opd.tokenResetTime); follow-up fee within the doctor's follow-up days, once, reason stored; queue order with late grace, priority credit and a 5-place cap; call next / start / complete (409 INVALID_STATUS); day-end NO_SHOW for past days; TV board with display-device tokens (tokens and rooms only); SMS on book / reschedule / cancel; new permissions and 4 settings; docs/checklists/M02.md | 2a7543a..777c21c |
| 11-12-2026 | A06 | workspace | docs/specs/M02.md written from the M02 spec artifact | (this commit) |
| 10-12-2026 | W04 | hms-web | M01 patient screens (131 Vitest tests, Playwright patient flow on dev): /registration search (F3, F2 after a search, pre-fill from the search text), top-bar patient search (↑/↓/Enter, scanner-friendly; hidden on /registration), /registration/new Quick/Full form (age ↔ DOB with 1 July estimate, guardian under 18, Enter saves, Esc cancels, live possible-matches panel), duplicate dialog with side-by-side compare ("Use this patient" / "Create anyway" with reason, same Idempotency-Key), success screen with UHID and print, /patients/:id profile (PatientBanner, Details edit with locked sensitive fields or ReasonDialog, VERSION_CONFLICT reload, alerts, empty Visits/Bills, merged → survivor redirect), /patients/merge (admin), print layouts 80 mm card / wristband / A5 with Code 128 barcode; react-to-print + JsBarcode added; orval generates header parameters; en + hi | 49005ca..6d2ec6b |
| 10-12-2026 | A05 | hms-api | M01 patient registration API (194 tests): patient / alert / merge tables with pg_trgm name index and hand-written CHECKs; quick + full registration with UHID `UHID/2026-27/000123-6` (gapless numbering + Luhn check digit), Idempotency-Key, audit; duplicate scoring with the spec's weights (≥ 85 refused until `duplicateOverride.reason`); search by mobile / UHID / fuzzy name; PATCH with version check and sensitive fields (`patient.edit_sensitive` + reason); SMS queued to old + new mobile; merge (older survives, alerts move, snapshot kept); alerts; patient card PDF (pdfmake, QR = UHID); idempotency now stores only 2xx; docs/checklists/M01.md | 73f3d47..0b83307 |
| 10-12-2026 | A05 | workspace | docs/specs/M01.md written from the M01 spec artifact | ae6a4a5 |
| 07-12-2026 | G1 | workspace | Platform gate: root `pnpm dev` runs api:gen itself when hms-web's generated client is missing (fresh clone); readiness report all pass | 64f8d10, af76dde |
| 07-12-2026 | G1 | hms-api | Platform gate v0.1.0: fresh clone installs before .env exists (prisma.config.ts), long test files refresh their tokens (keepFresh), G1 decisions; `pnpm check` green in a fresh clone (153 tests); tag v0.1.0 | 3582cb8..5aa7c85, v0.1.0 |
| 07-12-2026 | G1 | hms-web | Platform gate v0.1.0: README note on the first api:gen; `pnpm check` part green (107 tests + build), 4 Playwright flows pass on dev (token refresh skipped by design); tag v0.1.0 | cc5060f, v0.1.0 |
| 07-12-2026 | W03 | hms-web | Admin set-up screens (105 Vitest tests, Playwright set-up flow on dev): one master list page (search, active filter, paging, side-sheet form, deactivate with confirm) for departments, doctors, service categories, services and payer types; ₹ typed and sent as paise (digit maths, no floats), GST select in basis points, HSN/SAC; optional doctor ↔ login link; hospital profile with first-run 404 handled; a form per setting with "Use default"; numbering formats with live preview; CSV import of services (own small parser, row checks, per-row results); dashboard set-up checklist; hospital name from GET /hospital/public (VITE_HOSPITAL_NAME removed); API errors mapped to fields (applyApiError); en + hi | 2c064ae..d1caf36 |
| 07-12-2026 | W03 | hms-api | Requested in W03 (developer's "ok"): operation id listServiceCategorys → listServiceCategories (plural option in registerMaster), openapi test extended (153 tests) | 53a5f63 |
| 07-12-2026 | A04 | hms-api | Masters, settings, numbering formats (153 tests): masters tables (departments, doctors, service categories, services, payer types, single-row hospital profile; paise BigInt, GST basis points, hand-written CHECKs); list / create / update / deactivate / activate for each master (no deletes), /options pickers with active rows only, 409 CODE_EXISTS; hospital profile with a public name endpoint; settings catalog (Zod rule + default per key) with GET/PUT /settings; GET/PUT /numbering-formats with next-number preview (count never moves back); new permission admin.masters.view; `pnpm db:seed` creates default number series; `pnpm db:seed:demo` (dev only) loads 12 departments, 20 doctors, 150 services, 2 payer types; test timeout 60 s | 34963c2..96f4e7c |
| 06-12-2026 | W02 | hms-web | App shell + sign-in (62 Vitest tests, 3 Playwright flows): axios layer with in-memory access token, one shared refresh on 401 (Web Locks across tabs), sign-out on failure, session restored on reload; RequireAuth / RequirePermission, `<Can>`, usePermission; login with a message per API code, forced change password, 15-min idle lock that ends the server session; sidebar from a permission-aware menu config (domain colours), top bar, user menu; 403 / 404 / coming-soon pages; components/hms first set incl. server-side DataTable; lib/format (paise, IST); Admin > Users on the A03 endpoints; all text en + hi. Orval config fixed (GETs were generated as mutations). | 737090a..96a7697 (local) |
| 06-12-2026 | W02 | hms-api | Requested by W02 ("go 1 and 2"): ACCESS_TOKEN_TTL_SECONDS (short tokens outside production) and `lockedUntil` on ACCOUNT_LOCKED (RFC 7807 extension members); idempotency in-progress test made timing-independent (133 tests) | e9fddb0..e260af4 (local) |
| 06-12-2026 | A03 | hms-api | Own JWT auth (129 tests in total): auth_users / roles / permissions / role_permissions / user_roles / sessions + core_rate_limits; login (access JWT 15 min + rotating httpOnly refresh cookie, fixed 8 h session), refresh with reuse detection (family revoked), logout, logout-all, me, change-password with a pending-change gate; lockout 15 min after 5 failures; login rate limit 10/min/IP (Postgres store); requireAuth / requirePermission (60 s cache); admin user + role API; 24 roles, ~110 permissions with default mapping, first admin seeded from env; audit of every change; cookie flags and log redaction tested | 741d546..c43ce97 (pushed) |
| 06-12-2026 | A02 | hms-api | Core libraries with tests (92 tests): RFC 7807 errors + errorHandler, requestId, pino redaction, validate(), ids (uuidv7), money (paise, half-up rounding, Indian words), time (IST, financial year), core tables (audit append-only via trigger, idempotency keys, settings, number sequences, notify messages), audit/settings libs, idempotency middleware, gapless numbering (200-call race passes), jobs/notify/storage interfaces with local implementations and signed file links, OpenAPI registry + /openapi.json + dev-only Swagger UI | 8dcef79..d4f16e9 (pushed) |
| 06-12-2026 | W01 | hms-web | Vite 8 + React 19 + strict TS; Tailwind 4 + shadcn/ui (radix, vega; 19 components, `field` instead of `form`) with HMS domain colours; React Router 7, TanStack Query, Zustand, RHF + Zod, react-i18next (en/hi), axios instance + orval config; placeholder page with app name, en/hi toggle, API status; Vitest + RTL (6 tests), Playwright smoke | ff19c15..f813200 (pushed) |
| 06-12-2026 | W01 | workspace | `pnpm dev` now uses scripts/dev.mjs (stdin closed, [api]/[web] prefixes, Ctrl+C stops both) instead of concurrently, which never started the API on Windows | cea5dde (pushed) |
| 06-12-2026 | A01 | hms-api | TypeScript ESM Express 5 app on Neon: Prisma 7.10.1 + Neon adapter (pooled DATABASE_URL; CLI on DIRECT_URL via prisma.config.ts), empty init migration on dev, Zod env check, GET /api/v1/health with SELECT 1, Vitest + Supertest on the test branch with a branch guard (7 tests), ESLint/Prettier, tsup build, CLAUDE.md, README, docs/decisions.md. Neon branches dev + test created. | 2554271..a371342 (pushed) |
| 06-12-2026 | S00 | workspace | Cloned hms-api and hms-web (both empty, `main`); BUILD_PLAN.md generated from "HMS Solo Build.html" (56 steps + 7 session prompts); pnpm 12.26.0 installed; root `pnpm install` (concurrently 9.2.5, lockfile, packageManager pinned); root git init with origin hms-workspace | 65f04ef (pushed) |

## API ready for web (endpoints finished, tested and in openapi.json)
| Endpoint | Purpose | Since step | Used by web step |
|----------|---------|------------|------------------|
| GET/POST /api/v1/ipd/wards, /ipd/rooms, /ipd/beds; PATCH …/{id} | list (`ipd.view`, `?wardId=&includeInactive=`); create / change / retire (`ipd.master.manage`): ward `{code, name, block, floor, departmentId, type, genderRule, acceptanceRequired}`, room `{wardId, code, name}`, bed `{code, wardId, roomId, category, tariffClass, equipment[], isolationCapable, isVirtual}`; 409 WARD_CODE_TAKEN / ROOM_CODE_TAKEN / BED_CODE_TAKEN / WARD_IN_USE / BED_IN_USE | A11 | W10 |
| PATCH /api/v1/ipd/beds/{id}/status | `{action: BLOCK (reason) \| UNBLOCK}` (`ipd.bed.manage`) or `START_CLEANING \| READY` (`ipd.bed.status`); 409 INVALID_STATE | A11 | W10 |
| GET /api/v1/ipd/beds/board?block=&wardId=&category=&status= | `ipd.view`: `{beds[] (ward, roomCode, occupant {admissionId, ipNo, patient, admittedAt, status, EDD, mlc}, reservation {holdUntil, patient}, flags {cleaningOverdue, absenceOverdue}), summary[] per category, totals, waitlist {EMERGENCY, URGENT, ELECTIVE}, generatedAt}`; poll every 15 s | A11 | W10 |
| POST/GET /api/v1/ipd/admission-requests, GET …/{id}, GET …/{id}/bed-suggestions, POST …/{id}/reserve, POST …/{id}/cancel | `ipd.request.create` / `ipd.view`: request `{patientId, source, sourceRef, doctorId, bedCategory, needs[], priority, plannedAt, expectedStayDays, estimate, deposit, clinicalNote}` (409 ACTIVE_REQUEST_EXISTS / ACTIVE_ADMISSION_EXISTS, 423 PATIENT_BLOCKED); list `?status=OPEN` in waitlist order (`score`, `waitingMinutes`); top 5 beds with reasons; reserve `{bedId}` (409 BED_NOT_AVAILABLE + `suggestions`, 423 BED_BLOCKED); cancel `{reason}` | A11 | W10 |
| POST /api/v1/ipd/admissions | `ipd.admit`: `{requestId, bedId, payer CASH/TPA/SCHEME/CORPORATE, preauthRef, provisionalDiagnosis, expectedDischargeDate, deposit, genderOverrideReason}` → 201 detail with `ipNo`; 409 BED_NOT_AVAILABLE (+ `suggestions[{bedId, code}]`) / ACTIVE_ADMISSION_EXISTS / INVALID_STATE, 423 BED_BLOCKED, 422 GENDER_RULE (override: `ipd.gender.override` + reason, else 403) | A11 | W10 |
| GET /api/v1/ipd/admissions, GET/PATCH …/{id}, POST …/{id}/cancel, POST …/{id}/change-doctor, POST …/{id}/documents?kind= | list `?status=ACTIVE&wardId=&patientId=&ipNo=&page=`; detail with `bedTimeline[]`, `transfers[]`, `passes[]` (with `qr`), `checklist[]`, `documents[]` (signed `url`); PATCH `{expectedDischargeDate, provisionalDiagnosis, preauthRef}` (`ipd.edd.update`); cancel `{reason}` (`ipd.admit`, before any transfer); change doctor `{doctorId, reason}` (`ipd.transfer`); upload raw PDF / JPEG / PNG ≤ 5 MB with its Content-Type (415 FILE_TYPE_NOT_ALLOWED, 413 PAYLOAD_TOO_LARGE) | A11 | W10 |
| POST /api/v1/ipd/admissions/{id}/transfers, GET /ipd/transfers?toWardId=, POST /ipd/transfers/{id}/accept \| complete \| cancel | `ipd.transfer` (accept: `ipd.transfer.accept`): request `{type BED/WARD/STEP_UP/STEP_DOWN/UPGRADE/DOWNGRADE, urgency, reason, toWardId, toBedId}` (409 TRANSFER_OPEN / PATIENT_AWAY / BED_NOT_AVAILABLE); accept `{toBedId}`; complete `{toBedId, handover {sbar, pendingMeds, linesDrains, belongings, reports}, overrideReason}` (422 TRANSFER_NOT_ACCEPTED / HANDOVER_INCOMPLETE (errors[]) / FORM_REQUIRED (upgrade consent) / BED_REQUIRED) | A11 | W10 |
| POST /api/v1/ipd/admissions/{id}/temporary-absence, POST …/{id}/return | `ipd.transfer`: `{reason}` → bed TEMP_ABSENT (held); return → OCCUPIED | A11 | W10 |
| POST /api/v1/ipd/admissions/{id}/passes, POST /ipd/passes/{id}/revoke, POST /ipd/passes/scan, GET /ipd/gate-log | `ipd.pass.manage` (log: `ipd.view`): issue `{type ATTENDANT/VISITOR, name, relation, mobile}` → `passNo` `PASS-<IP>-<n>`, `qr` (422 PASS_LIMIT); revoke `{reason}`; scan `{qr, direction IN/OUT}` → `{allowed, pass, patient, bed}` or 422 PASS_INVALID / OUTSIDE_VISITING_HOURS (logged either way); log `?admissionId=` or `?date=` | A11 | W10 |
| POST /api/v1/ipd/admissions/{id}/discharge-advice (+ /cancel), POST …/clearances/{item}, GET /ipd/discharges, POST …/{id}/discharge | advise `{plannedAt}` (`ipd.discharge.advise`) creates the checklist; cancel `{reason}`; clear `{status DONE/NA, note}` (`ipd.discharge.clear`; 422 ITEM_MANDATORY, 404 ITEM_NOT_FOUND); cockpit with `pendingMandatory`, `advisedMinutesAgo`; discharge `{type NORMAL/REFERRED/LAMA/DAMA/ABSCONDED/EXPIRED, note, witnessName, witnessRelation, referredTo, causeOfDeath, deathAt}` (`ipd.discharge`; 409 INVALID_STATE (not advised), 422 CLEARANCE_PENDING (errors[] `checklist.<ITEM>`) / FORM_REQUIRED / DETAILS_REQUIRED) | A11 | W10 |
| POST /api/v1/emr/visits/{visitId}/vitals | `nursing.vitals.record` or `emr.write`: `{temperatureF, pulse, bpSystolic, bpDiastolic, respRate, spo2, weightKg, heightCm, confirmOutOfRange}` (at least one; both BP or none) → 201 with `bmi`, `outOfRange`, `recordedBy`; 422 VITALS_OUT_OF_RANGE (errors[] per field) until confirmed; 409 VISIT_NOT_OPEN (no-show) | A09 | W08 |
| GET /api/v1/emr/visits/{visitId}/summary | `emr.view`: `{visit (token, status, patient, doctor), alerts[], vitals[] newest first, note \| null, prescription \| null, canSign}` | A09 | W08 |
| PUT /api/v1/emr/visits/{visitId}/note | `emr.write`: save the draft (autosave) `{complaints, history, examination, diagnosis, icd10Code (J18.9 form), advice, followUpDate}`; 409 NOTE_LOCKED once signed, VERSION_CONFLICT on a simultaneous first save | A09 | W08 |
| POST …/note/sign, POST …/note/addenda | `emr.sign`, the visit's doctor or `emr.sign.any` (403 NOT_VISITS_DOCTOR): sign (422 NOTE_INCOMPLETE without complaints + diagnosis, 409 NOTE_LOCKED); addendum `{text, reason}` on a signed note → 201 note with `addenda[]` (409 NOTE_NOT_SIGNED on a draft) | A09 | W08 |
| PUT /api/v1/emr/visits/{visitId}/prescription | `emr.prescribe`: `{items[{stockItemId \| genericName, dose, frequency (1-0-1, ½-0-½, OD/BD/TDS/QID/HS, SOS, STAT), timing BEFORE_FOOD/AFTER_FOOD/WITH_FOOD/EMPTY_STOMACH/BEDTIME/ANY_TIME, durationDays, route, instructionsEn, instructionsHi}]}` (0–30, replaces the draft) → lines with `drugName, genericName, schedule, perDay, courseUnits` and `warnings[{type ALLERGY\|DUPLICATE_DRUG, lineNos, message, alertText}]`; 422 STOCK_ITEM_NOT_FOUND (errors[] per line); 409 RX_LOCKED | A09 | W08 |
| POST …/prescription/sign | `emr.sign`, visit's doctor or `emr.sign.any`: gives `rxNo` `RX/2026-27/000001`; warnings stay (not blocking); 422 RX_EMPTY, 409 RX_LOCKED | A09 | W08 |
| GET /api/v1/emr/prescriptions/{id}/pdf?size=A5\|A4 | `emr.view`: prescription PDF, A5 by default (signed only; 409 RX_NOT_SIGNED) | A09 (size: W08 handoff) | W08 |
| GET /api/v1/emr/drugs?search=&limit= | `emr.prescribe`: active drugs `{items[{id, code, name, genericName, form, strength, schedule}]}` (limit 1–50, default 20); no stock or prices | 14-12-2026 (W08 handoff) | W08 |
| GET /api/v1/emr/patients/{patientId}/history?limit= | `emr.view`: past OPD visits newest first with note (status, complaints, diagnosis, ICD-10, follow-up) and prescription (rxNo, status, lines) | A09 | W08 |
| GET/POST /api/v1/emr/templates, PATCH …/{id} | `emr.write`, the signed-in user's own: list `?type=NOTE\|RX_SET`; create `{type, name, content}` (NOTE: note fields; RX_SET: `{items[]}` as Rx lines); patch `{name, content, isActive}`; 409 TEMPLATE_NAME_TAKEN, 404 TEMPLATE_NOT_FOUND (another user's) | A09 | W08 |
| GET/POST /api/v1/stock/items, GET/PATCH …/{id} | list `stock.view` (search code / name / generic / barcode, `active`, paging); create / change `stock.master` (code, name, genericName, form, strength, manufacturer, schedule NONE/H/H1/X, hsn, gstRateBp (default 1200), packSize, unit, barcode, reorderLevel; PATCH `isActive`); 409 CODE_EXISTS / BARCODE_EXISTS. Quantities are units (tablet, bottle); MRP and rates per unit | A08 | W07 |
| GET /api/v1/stock/items/lookup?code= | `stock.view`: scanned barcode or item code → `{item, available}` (sellable units in the main store); 404 ITEM_NOT_FOUND | A08 | W07 |
| GET/POST /api/v1/stock/suppliers, PATCH …/{id} | `stock.view` / `stock.master`: name, GSTIN (checked), drugLicenceNo, contact, phone, email, address, isActive | A08 | W07 |
| GET/POST /api/v1/stock/grns, GET/PUT …/{id}, POST …/{id}/finalize, POST …/{id}/cancel | `stock.receive`: draft `{supplierId, invoiceNo, invoiceDate, note?, lines[{itemId, batchNo, expiry, qty, freeQty, rate (before GST), mrp (incl. GST), gstRateBp?}]}` with totals; PUT replaces a draft; finalize → `GRN/2026-27/000001`, stock + ledger; cancel a draft `{reason}`. 422 SHORT_EXPIRY (setting stock.minShelfDaysAtGrn 180), MRP_BELOW_RATE, BATCH_DETAILS_DIFFER; 409 DUPLICATE_SUPPLIER_INVOICE, INVALID_STATUS | A08 | W07 |
| GET/POST /api/v1/stock/purchase-returns | `stock.view` / `stock.adjust`: `{supplierId, reason, lines[{batchId, qty}]}` → `PRT/…` at purchase rate; 409 INSUFFICIENT_STOCK | A08 | W07 |
| POST /api/v1/stock/adjustments, POST /stock/write-offs | `stock.adjust`: `{batchId, qty ±, reason}`; write off an expired batch `{batchId, reason?}` (422 NOT_EXPIRED) → the ledger entry | A08 | W07 |
| GET /api/v1/stock/balances, /stock/near-expiry?days=, /stock/expired, /stock/reorder, /stock/ledger?itemId=\|batchId= | `stock.view`: stock by item with batches (qty, value at purchase rate); near expiry (30 / 60 / 90, default setting) and expired with `daysLeft`, `value`; items at or below reorder level (`shortBy`); ledger with `balanceAfter` | A08 | W07 |
| GET /api/v1/pharmacy/fefo?itemId=&qty= | `pharmacy.sell`: `{available, short, picks[{batchId, batchNo, expiry, qty, mrp}]}`; skips batches expiring within pharmacy.minShelfDaysAtSale (30) | A08 | W07 |
| POST /api/v1/pharmacy/sales | `pharmacy.sell`, Idempotency-Key: `{patientId \| customerName (+ customerMobile), prescriberName?, prescriberRegNo?, rxRef?, rxDate?, lines[{itemId, qty, batchId?, scannedBatchNo?, rate?, dosage? (≤200 chars, printed on the bill)}]}` → sale with lines (a line may split over batches), `invoiceId`, `invoiceNo` `PH/26-27/…`, `total`; then pay with POST /billing/payments. 422 BATCH_MISMATCH, BATCH_EXPIRED, PRICE_ABOVE_MRP, DISCOUNT_ABOVE_LIMIT, SCHEDULE_RX_REQUIRED (errors[] per field), SCHEDULE_X_NOT_SUPPORTED, ITEM_INACTIVE; 403 DISCOUNT_NOT_ALLOWED; 409 INSUFFICIENT_STOCK (errors[] path `body.lines.N.qty`) | A08 | W07 |
| POST /api/v1/pharmacy/sales/quote | `pharmacy.sell`: `{lines}` as for a sale (no customer, no prescriber) → `{lines[{lineIndex, itemId, itemName, schedule, batchId, batchNo, expiry, qty, rate, mrp, gstRateBp, taxable, gst, amount}], totals{gross, taxable, gst, roundOff, net}, needsRx}`; same checks and errors as the sale (no SCHEDULE_RX_REQUIRED); writes and holds nothing | A08 | W07 |
| GET /api/v1/pharmacy/sales?patientId=&invoiceNo=&status=&from=&to=, GET …/{id} | `pharmacy.view`: sales (summary) / one sale with lines (`returnedQty`, `dosage`), returns, prescriber, `returnableUntil` | A08 | W07 |
| POST /api/v1/pharmacy/sales/{id}/cancel | `pharmacy.sell`: `{reason}`, unpaid only (409 SALE_PAID): stock back, bill cancelled with a credit note | A08 | W07 |
| POST /api/v1/pharmacy/sales/{id}/returns | `pharmacy.return`, Idempotency-Key: `{reason, lines[{saleLineId, qty, restock (default true)}]}`, fully paid sales only (409 SALE_NOT_PAID), within pharmacy.returnWindowDays (422 RETURN_NOT_ALLOWED), 422 RETURN_EXCEEDS_SOLD → `{sale, creditNoteNo, amount, refundIds}`; the refunds are approved / paid in billing | A08 | W07 |
| GET /api/v1/pharmacy/h1-register?from=&to=&itemId=, GET /pharmacy/reports/daily-sales?date= | `pharmacy.view`: H1 entries (patient, prescriber + reg. no., Rx, qtyOut / qtyIn, balance, invoiceNo); day summary (sales, cancelled, returns, totals, items) | A08 | W07 |
| Billing changes for pharmacy bills | bills have `kind` OP / PHARMACY (list filter `kind`), `customer {name, mobile}` when there is no patient, `totals.credited`, `returnNotes[]`, lines `taxInclusive`; payments `patientId` may be null; POST /billing/invoices/{id}/cancel on a pharmacy bill → 409 PHARMACY_BILL | A08 | W06 (check), W07 |
| POST /api/v1/auth/login | `{username, password}` → `{accessToken, accessTokenExpiresAt, sessionExpiresAt}` + cookie `hms_rt`; 401 INVALID_CREDENTIALS, 423 ACCOUNT_LOCKED (with `lockedUntil` since W02), 403 ACCOUNT_INACTIVE, 429 TOO_MANY_LOGIN_ATTEMPTS | A03 | W02 (used) |
| POST /api/v1/auth/refresh | cookie only → new access token + rotated cookie; 401 REFRESH_TOKEN_MISSING / _INVALID / _REUSED, SESSION_EXPIRED, ACCOUNT_INACTIVE (all mean: go to login) | A03 | W02 (axios 401 interceptor) |
| POST /api/v1/auth/logout · /auth/logout-all | 204; logout needs only the cookie, logout-all needs the bearer token | A03 | W02 |
| GET /api/v1/auth/me | user, roles, permissions (for menus and `<Can>`); works while a password change is pending | A03 | W02 |
| POST /api/v1/auth/change-password | `{currentPassword, newPassword}` → new access token; 400 CURRENT_PASSWORD_WRONG / PASSWORD_UNCHANGED / PASSWORD_CONTAINS_USERNAME, 422 weak password. Any other route answers 403 PASSWORD_CHANGE_REQUIRED until done | A03 | W02 |
| GET/POST /api/v1/admin/users, PATCH /admin/users/{id}, POST …/{id}/activate · /deactivate · /reset-password, PUT …/{id}/roles, GET /admin/roles | user admin (admin.users.view / admin.users.manage); create and reset return a one-time `temporaryPassword`; 409 USERNAME_TAKEN, CANNOT_DEACTIVATE_SELF, CANNOT_REMOVE_OWN_ADMIN; 422 UNKNOWN_ROLE | A03 | W02 (Admin > Users) |
| GET /api/v1/masters/{departments,doctors,services,service-categories,payer-types} | paged list (`search`, `active`, `page`, `pageSize`; departments also `type`, doctors `departmentId`, services `categoryId` / `departmentId`) → `{items,total,page,pageSize}`; needs admin.masters.view | A04 | W03 (used) |
| POST /api/v1/masters/{…}, PATCH …/{id}, POST …/{id}/deactivate · /activate | create / edit / switch off and on (admin.masters.manage); codes upper-cased, 409 CODE_EXISTS; 404 `<MASTER>_NOT_FOUND`; doctors 422 UNKNOWN_DEPARTMENT / DEPARTMENT_INACTIVE / UNKNOWN_USER, 409 USER_ALREADY_LINKED; services 422 UNKNOWN_CATEGORY / CATEGORY_INACTIVE. Money in paise, GST in basis points (`gstRateBp`) | A04 | W03 (used) |
| GET /api/v1/masters/{…}/options | pickers for other screens: active rows only (doctors also need an active department), `search`, `limit` ≤ 50; any signed-in user | A04 | W03, then registration / OPD / billing |
| GET /api/v1/hospital/public · GET /hospital · PUT /hospital | `{name}` without sign-in (login page, top bar); full profile when signed in (404 HOSPITAL_PROFILE_NOT_SET until saved); edit with admin.settings.manage (GSTIN checked, logo = file key only) | A04 | W03 (login page, top bar, hospital profile) |
| GET /api/v1/settings · PUT /settings/{key} | every setting with value, default, isDefault, description; PUT `{value}` checked against the key's rule (422 paths under `body.value`), 404 SETTING_NOT_FOUND; admin.settings.manage | A04 | W03 (used) |
| GET /api/v1/numbering-formats · PUT /numbering-formats/{docType} | prefix, padding, financial year, nextValue and `preview` per document type (UHID, INVOICE, RECEIPT, REFUND, PHARMACY_SALE, GRN); PUT `{prefix, padding}`; admin.settings.manage | A04 | W03 (used) |
| POST /api/v1/patients | register (`patient.create`, Idempotency-Key header required): `mode` QUICK (firstName, gender M/F/OTHER, `dateOfBirth` or `ageYears`, mobile, category, defaultPayer) or FULL (+ addressLine, city, state, pincode); guardian required under 18; 201 Patient with `uhid`, `fullName`, `ageYears`, `dobEstimated`, `version`. 409 DUPLICATE_SUSPECTED with `candidates` → resend with `duplicateOverride: {reason}`; 422 VALIDATION_FAILED | A05 | W04 (used) |
| POST /api/v1/patients/duplicate-check | live duplicate panel while typing (`patient.create`): same fields + `excludePatientId` → candidates `{patientId, uhid, fullName, score, matched}` with score ≥ 60 | A05 | W04 (used) |
| GET /api/v1/patients/search?q= | `patient.view`; q ≥ 2 chars: mobile (family list), UHID with or without check digit, 14-digit ABHA, or part of a name (fuzzy); top 20 PatientSummary with `mobileMasked` | A05 | W04 (used) |
| GET /api/v1/patients/{id} | full Patient with active `alerts`; 404 PATIENT_NOT_FOUND; 409 PATIENT_MERGED with `survivor {id, uhid}` (redirect) | A05 | W04 (used) |
| PATCH /api/v1/patients/{id} | `patient.edit`; body needs `version`; 409 VERSION_CONFLICT; name / gender / DOB → 422 SENSITIVE_FIELD unless `patient.edit_sensitive` + `reason` (estimated → real DOB allowed) | A05 | W04 (used) |
| POST /api/v1/patients/{id}/merge | `patient.merge` (ADMIN): `{otherPatientId, reason, survivorId?}` → `{survivor, merged}`; 422 MERGE_SAME_PATIENT, 409 PATIENT_MERGED | A05 | W04 (used, merge page) |
| GET /api/v1/patients/{id}/card | patient card PDF (`application/pdf`, inline), QR = UHID | A05 | W04 (used) |
| POST /api/v1/patients/{id}/alerts · POST …/alerts/{alertId}/deactivate | `patient.edit`: `{text, severity}` (LOW/MEDIUM/HIGH, default MEDIUM); 404 PATIENT_ALERT_NOT_FOUND | A05 | W04 (used) |
| GET/POST /api/v1/opd/schedules, PATCH …/{id}, POST …/{id}/deactivate | weekly sessions (view: `opd.view`; write: `opd.schedule.manage`, ADMIN): `{doctorId, weekday 1-7, startTime, endTime "HH:MM", slotMinutes 5-60, maxPatients, room}`; 409 SCHEDULE_OVERLAP (doctor or room) | A06 | W05 |
| GET/POST /api/v1/opd/schedule-exceptions, POST …/{id}/deactivate | leave (whole day or times) / EXTRA_SESSION with reason; 409 APPOINTMENTS_BOOKED when leave would hide bookings, SCHEDULE_OVERLAP; 422 DATE_IN_PAST | A06 | W05 |
| GET /api/v1/opd/doctors/{doctorId}/slots?date= | `opd.view`: `{onLeave, sessions[{kind, startTime, endTime, room, booked, maxPatients, slots[{time, status FREE/BOOKED/BLOCKED/PAST/FULL, appointmentId}]}]}` | A06 | W05 |
| GET /api/v1/opd/appointments?date=&doctorId=&patientId=&status= · GET …/{id} | `opd.view`; date or patientId required; Appointment with patient / doctor briefs, `slotTime`, `room`, `status`, `visitId`, `token` | A06 | W05 |
| POST /api/v1/opd/appointments | `opd.register`, Idempotency-Key: `{patientId, doctorId, date, slotTime, type NEW/FOLLOW_UP, source COUNTER/PHONE/WEBSITE}`; 409 SLOT_TAKEN (`nextFree` times), DUPLICATE_APPOINTMENT (`appointmentId`), SESSION_FULL, PATIENT_MERGED (`survivor`); 404 SLOT_NOT_FOUND; 422 SLOT_BLOCKED / SLOT_IN_PAST / OUTSIDE_BOOKING_WINDOW / FOLLOW_UP_NOT_ALLOWED / DOCTOR_INACTIVE; 423 PATIENT_BLOCKED | A06 | W05 |
| PATCH /api/v1/opd/appointments/{id} · POST …/{id}/cancel | reschedule `{date, slotTime}` (same checks) / cancel `{reason}`; only BOOKED, else 409 INVALID_STATUS | A06 | W05 |
| POST /api/v1/opd/appointments/{id}/check-in | `opd.register`, Idempotency-Key: `{priorityFlags?: PREGNANT/DIVYANG/EMERGENCY…}` → 201 Visit with `token`, `position`, `fee {paise, kind, reason}`; 422 NOT_TODAY; 409 INVALID_STATUS / DUPLICATE_VISIT | A06 | W05 |
| POST /api/v1/opd/visits/walk-in · GET /opd/visits/{id} | walk-in `{patientId, doctorId, priorityFlags?}` (Idempotency-Key) → Visit + position; 409 APPOINTMENT_EXISTS (`appointmentId`: check in instead), DUPLICATE_VISIT; 422 DOCTOR_ON_LEAVE | A06 | W05 |
| GET /api/v1/opd/queues/{doctorId}?date= | `opd.queue.view`: `{nowServing[], waiting[] (with position, priority applied), counts}` | A06 | W05 |
| POST /api/v1/opd/queues/{doctorId}/call-next · POST /opd/visits/{id}/start · …/complete | call: `opd.queue.call` (DOCTOR, NURSE), 409 QUEUE_EMPTY; start / complete: `opd.consult` (DOCTOR), 409 INVALID_STATUS out of order | A06 | W05 |
| POST /api/v1/opd/day-end | `opd.token.manage`: `{date?}` (default yesterday's token day; today → 422 DAY_NOT_OVER) → counts of NO_SHOW | A06 | D01 (cron) |
| GET /api/v1/billing/charges?patientId=&status= | `billing.view`: a patient's charges (default OPEN, waiting to be billed); OPD consultation fees appear here after check-in / walk-in | A07 | W06 (used) |
| POST /api/v1/billing/invoices | `billing.create`, Idempotency-Key: draft bill `{patientId, visitId?, payerTypeId? (default CASH), chargeIds[], services[{serviceId, qty}]}`; 409 CHARGE_NOT_OPEN, 422 SERVICE_NOT_FOUND / SERVICE_INACTIVE / PAYER_TYPE_NOT_FOUND | A07 | W06 (used) |
| GET /api/v1/billing/invoices?patientId=&status=&from=&to=&mode=&cashierId=&limit=, GET …/{id} | `billing.view`: bills (summary; `from`/`to` IST dates, from ≤ to; `mode` = a confirmed payment in that mode; `cashierId` = made the bill or took a payment) / one bill with lines (each with `lineDiscount` and `discount` = line + bill share), totals (`gross, discount, taxable, gst, roundOff, net, paid, refunded, due`), payments (with `refundable`), refunds, pendingDiscount, creditNote | A07 | W06 (used) |
| POST …/invoices/{id}/lines, DELETE …/lines/{lineId}, PATCH …/lines/{lineId} | `billing.create`, draft only (409 INVOICE_FINAL, DISCOUNT_PENDING): add `{chargeId}` or `{serviceId, qty}`, remove (a charge reopens), change qty `{qty}` of a rate-list line (422 LINE_QTY_FIXED for charge lines, 404 LINE_NOT_FOUND); any line change removes the discount | A07 (PATCH 13-12-2026) | W06 (used) |
| POST …/invoices/{id}/discount | `billing.create`: `{amount (bill share), lines?[{lineId, amount}], reason, note?, requestApproval?}`; the limit counts line + bill together; within it 200; above: 403 APPROVAL_LIMIT (`basisPoints`, `limitBasisPoints`) or 202 with `pendingDiscount`; all 0 removes; 422 DISCOUNT_EXCEEDS_TOTAL, DISCOUNT_EXCEEDS_LINE, LINE_NOT_FOUND | A07 (lines 13-12-2026) | W06 (used) |
| GET /api/v1/billing/discount-requests, POST …/{id}/decide | `billing.discount.approve`: pending list (`amount` = total, `billAmount`, `lines[{lineId, amount}]`); `{approve, note?}`; 403 SAME_USER / APPROVAL_LIMIT, 409 ALREADY_DECIDED | A07 | W06 (used) |
| POST …/invoices/{id}/finalize | `billing.create`: number `OP/26-27/0000001`, frozen; 409 DISCOUNT_PENDING, 422 EMPTY_BILL | A07 | W06 (used) |
| POST …/invoices/{id}/cancel | `billing.cancel`: `{reason}`; final bill → credit note; 409 UNREFUNDED_PAYMENTS, REFUND_IN_PROGRESS, INVALID_STATUS | A07 | W06 (used) |
| GET …/invoices/{id}/pdf | `billing.view`: A4 bill PDF (final / cancelled; draft 409 INVOICE_NOT_FINAL) | A07 | W06 (used) |
| POST /api/v1/billing/payments | `billing.collect`, Idempotency-Key, open shift (409 SHIFT_NOT_OPEN): `{invoiceId, mode CASH/UPI/CARD/CHEQUE, amount, reference (non-cash)}` → receipt `RC/…`; 409 INVOICE_NOT_FINAL, 422 PAYMENT_EXCEEDS_DUE, CASH_LIMIT_269ST | A07 | W06 (used) |
| GET /api/v1/billing/payments/{id}/receipt | `billing.view`: receipt PDF on `billing.receiptPaperSize` | A07 | W06 (used) |
| POST /api/v1/billing/refunds, GET /billing/refunds, POST …/{id}/decide, POST …/{id}/pay | ask `{paymentId, amount, reason}` (`billing.refund`, Idempotency-Key; 422 REFUND_EXCEEDS_PAID) → decide by another user (`billing.refund`; 403 SAME_USER) → pay out (`billing.collect`, open shift, Idempotency-Key, `reference` for non-cash; number `RF/…`) | A07 | W06 (used) |
| POST /api/v1/billing/shifts, GET …/current, POST …/current/close | `billing.collect`: open `{openingCash}` (409 SHIFT_ALREADY_OPEN); current with live `expected` per mode (or `shift: null`); close `{counted, reason?}` → CLOSED or PENDING_APPROVAL (422 DIFFERENCE_REASON_REQUIRED) | A07 | W06 (used) |
| GET /api/v1/billing/invoices/{id}/audit | `billing.view`: `{items[{id, at, action, entity, entityId, actor{id,name}\|null, note}]}` for the bill, its charges, discount requests, payments and refunds, oldest first | 13-12-2026 (W06 handoff) | W06 (used) |
| GET /api/v1/billing/cashiers | `billing.view`: `{items[{id, name}]}` users who have had a cashier shift (the bills list filter) | 13-12-2026 (W06 handoff) | W06 (used) |
| GET /api/v1/users/names?ids=a,b | any signed-in user: `{items[{id, name}]}` for 1–100 user ids (unknown ids left out); "received by", "approved by" | 13-12-2026 (W06 handoff) | W06 (used) |
| GET /api/v1/billing/shifts?status=, POST …/{id}/approve | `billing.shift.approve` (ACCOUNTS): shifts waiting for approval; approve (403 SAME_USER) | A07 | W06 (used) |
| GET /api/v1/opd/display?doctorIds=a,b | header `X-Display-Token` (no sign-in; 401 DISPLAY_TOKEN_INVALID): per doctor `{doctorName, room, nowServing, next[5]}` tokens only; poll every few seconds | A06 | W05 (TV page) |
| GET/POST /api/v1/opd/display-devices, POST …/{id}/deactivate | `opd.display.manage` (ADMIN): create returns the device `token` once | A06 | W05 |
| POST /api/v1/opd/visits/{id}/no-show | `opd.queue.call`: WAITING / CALLED → NO_SHOW (its appointment too); else 409 INVALID_STATUS | W05 (995dc38) | W05 |
| GET /api/v1/opd/visits?patientId=&limit= | `opd.view`: a patient's visits, newest first (limit 1-200, default 50) | W05 (995dc38) | W05 (Visits tab) |
| GET /api/v1/opd/my-doctor | any signed-in user: the doctor linked to this login, 404 NOT_A_DOCTOR | W05 (995dc38) | W05 (doctor desk) |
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
- A03: fixed 8 h session from login (no sliding) and the first admin from ADMIN_USERNAME / ADMIN_PASSWORD in .env, created once by `pnpm db:seed` (developer accepted both defaults) (06-12-2026).
- A03: access tokens are not checked against the DB per request (15 min max life); refresh sessions are revoked on logout / deactivate / password change or reset (06-12-2026).
- A03: login rate limit uses a Postgres store (core_rate_limits), not express-rate-limit's memory store, to stay serverless-safe (06-12-2026).
- A03: account lock end uses the API clock; the Neon clock differed by ~1.5 s and broke the lock test once (06-12-2026).
- Details of the A03 choices live in hms-api/docs/decisions.md.
- W02: hms-api got ACCESS_TOKEN_TTL_SECONDS (dev / test only) and `lockedUntil` on ACCOUNT_LOCKED, after the developer's "go 1 and 2" (06-12-2026).
- W02: hms-web pins @tanstack/react-table 8 (npm latest 9 is a rewrite with a new API) (06-12-2026).
- W02: one approved lint suppression: `react-hooks/incompatible-library` on the single useReactTable() line in DataTable.tsx; the rule stays on elsewhere (06-12-2026).
- W02: the idle lock signs out on the server (POST /auth/logout) and unlocks with a fresh login, so a locked screen holds no live session; unsaved form input on the page is lost (06-12-2026).
- W02: hospital name came from VITE_HOSPITAL_NAME until A04; replaced by GET /hospital/public in W03 (07-12-2026).
- W02: generated API client stays git-ignored; run `pnpm -C hms-web api:gen` after cloning and after API changes (orval wipes src/api/generated) (06-12-2026).
- A04: masters are deactivated, never deleted; pickers (`/options`) show active rows only and need just a signed-in user (07-12-2026).
- A04: new permission admin.masters.view (MANAGEMENT, ACCOUNTS); writes need admin.masters.manage; hospital profile, settings and number formats need admin.settings.manage (07-12-2026).
- A04: settings live in a code catalog (Zod rule + default per key, checked on write and read); OPD tokens are counted daily per doctor, the counter comes in A06 (07-12-2026).
- A04: doctor ↔ user link has no foreign key (masters don't touch auth tables); checked through the users service (07-12-2026).
- A04: demo data only through `pnpm db:seed:demo`, which refuses any branch but dev (07-12-2026).
- A04: Vitest test timeout raised from 20 s to 60 s: login-heavy tests take 4-9 s against Neon and passed 20 s on a slow hour (developer's choice) (07-12-2026).
- Details of the A04 choices live in hms-api/docs/decisions.md.
- W03: every master screen uses one generic MasterListPage + side Sheet form; masters are deactivated, never deleted (07-12-2026).
- W03: money input is text in rupees converted on the digits (lib/rupees.ts), never through floats (07-12-2026).
- W03: CSV import of services uses a small own CSV parser (no papaparse) and the normal create endpoint row by row, so the API applies every check; no bulk endpoint (developer accepted the default) (07-12-2026).
- W03: settings screen treats a value equal to its default as "using the default" (the API's isDefault stays false once a row is saved) (07-12-2026).
- G1: a fresh clone installs before .env exists (prisma.config.ts reads process.env.DIRECT_URL), and root `pnpm dev` runs api:gen itself when hms-web/src/api/generated is missing (07-12-2026).
- G1: API test files that sign in once refresh their access tokens (keepFresh) so a slow Neon run longer than 15 min does not turn into 401s (07-12-2026).
- G1: a client-side DB query / connection time limit (a dropped Neon connection hung one request for 4 min) is deferred to D01 (developer's choice) (07-12-2026).
- Details of the G1 choices live in hms-api/docs/decisions.md.
- A05: UHID = platform numbering + "-" + Luhn check digit (`UHID/2026-27/000123-6`), not the spec's `HSP-26-…` with gaps (developer's "ok") (10-12-2026).
- A05: name / gender / DOB edits need new permission patient.edit_sensitive (ADMIN) + reason (422 SENSITIVE_FIELD otherwise); the spec's change-request approval comes later (10-12-2026).
- A05: platform wins over the spec: 422 not 400, pg_trgm not OpenSearch, existing patient.* codes, Aadhaar not stored at all (10-12-2026).
- A05: duplicate override is `duplicateOverride: {reason}` (spec asks for a reason) instead of the step text's `force = true` (10-12-2026).
- A05: idempotency middleware now stores only 2xx responses, so a refused request can be corrected and resent with the same key (all routes) (10-12-2026).
- A05: concurrent registration of one person is serialised by an advisory lock on the mobile inside the create transaction (10-12-2026).
- A05: pdfmake renders with built-in Helvetica only (no ₹ glyph, money printed as "Rs."); file and URL access switched off (10-12-2026).
- Details of the A05 choices live in hms-api/docs/decisions.md; spec coverage in hms-api/docs/checklists/M01.md.
- W04: patient profile route is /patients/:id (UUID), not the spec's /patients/{uhid}: a UHID holds slashes (10-12-2026).
- W04: sensitive fields are locked for users without patient.edit_sensitive (no change-request workflow yet); admins give a reason in ReasonDialog (10-12-2026).
- W04: print layouts are built in the browser (react-to-print + JsBarcode Code 128, UHID only); the API PDF card is not used yet (10-12-2026).
- W04: patient form selects are native <select> (NativeSelect) for keyboard speed; the top-bar search is hidden on /registration (one search box per screen) (10-12-2026).
- W04: orval output setting headers: true, so header parameters (Idempotency-Key) become typed hook arguments (10-12-2026).
- A06: slots worked out on request from schedules + exceptions (no slot table, no nightly job); times stored as minutes after midnight IST (11-12-2026).
- A06: no double booking = day lock per doctor + date plus partial unique indexes (Prisma `partialIndexes` preview; WHERE text written as Postgres stores it) (11-12-2026).
- A06: tokens from one counter row per doctor per token day (INSERT … ON CONFLICT … RETURNING inside the check-in transaction); one hospital-wide prefix, label stored on the visit (11-12-2026).
- A06: queue and TV in Postgres with polling, not Redis / WebSocket; 409 INVALID_STATUS (step) not INVALID_STATE (spec); merged patient → 409 PATIENT_MERGED, deceased / inactive → 423 PATIENT_BLOCKED (11-12-2026).
- A06: follow-up fee = doctor master's followUpFee within followUpDays after a full-fee visit, once (unique follow_up_of_visit_id) (11-12-2026).
- A06: new permissions opd.queue.call (DOCTOR, NURSE), opd.consult (DOCTOR), opd.schedule.manage + opd.display.manage (ADMIN); RECEPTIONIST narrowed from opd.* (needs `pnpm db:seed`) (11-12-2026).
- A06: day end closes only days that are over; no appointment / visit numbers yet (11-12-2026).
- Details of the A06 choices live in hms-api/docs/decisions.md; spec coverage in hms-api/docs/checklists/M02.md.
- W05: TV display set up from a one-time link (#token=…&doctors=…) made in Admin → TV displays, saved in the TV's
  localStorage (a display-only device token, not a user token); /display sits outside AuthGate and /opd/display skips
  the refresh interceptor; a 401 sends the TV back to set-up (11-12-2026).
- W05: "register inline" = the patient picker links to /registration/new?q=… and the success screen's "Book OPD" returns
  to /opd?patientId=…; no second registration form inside OPD (11-12-2026).
- W05: no-show only on the doctor desk (after a call); the board makes one queue call per doctor (10 s), the desk 5 s,
  the TV 5 s; F4 book, F6 check-in / walk-in, F9 call next (11-12-2026).
- W05: the Visits tab needs opd.view (others see a short note instead of an error) (11-12-2026).
- A07: Noto Sans + Noto Sans Devanagari in hms-api/assets/fonts for all PDFs (OFL); D01 must ship assets/ (13-12-2026).
- A07: billing numbers per spec `OP/26-27/0000001`, `RC/`, `RF/`, `CN/` (short year, 16-character GST limit); UHID unchanged (13-12-2026).
- A07: refunds need two people (ask, another approves) and are paid out from a cashier shift; master rates are before GST (13-12-2026).
- A07: discount above the limit → 403 APPROVAL_LIMIT or a request (requestApproval); a line change removes the discount;
  cash limit per bill and per patient per IST day. Details: hms-api/docs/decisions.md, coverage docs/checklists/M08.md (13-12-2026).

- W06: bills and receipts print the API's own PDFs (hidden frame + print dialog), not react-to-print layouts, so a
  reprint is the same document; the receipt paper is the `billing.receiptPaperSize` setting (13-12-2026).
- W06: a split payment is several payments saved one after another, each with its own Idempotency-Key made when its
  row appears and kept until saved (a retry or double click cannot pay twice) (13-12-2026).
- W06: Approvals menu needs `billing.discount.approve`; cashiers pay out approved refunds from the Shift page (13-12-2026).

- A08: a pharmacy sale is finalized in one step and is a FINAL billing invoice of kind PHARMACY (`PH/26-27/0000001`);
  payment through billing payments; PHARMACIST has billing.view + billing.collect and opens a cashier shift (14-12-2026).
- A08: MRP includes GST: pharmacy lines are tax-inclusive (GST worked back per line, half up); walk-ins have a name
  (+ mobile) instead of a patient; 269ST counts the bill only for them (14-12-2026).
- A08: unpaid sale → cancel (credit note); fully paid sale → return within 7 days (RETURN credit note + refund
  requests in the A07 two-person flow); partly paid → neither (14-12-2026).
- A08: stock moves only through `moveStock` (conditional decrement, ledger with balance after); quantities in units;
  sellable = expiry after today + 30 days (pharmacy.minShelfDaysAtSale), separate from the 90-day report flag.
  Details: hms-api/docs/decisions.md, coverage docs/checklists/M05.md (14-12-2026).

- W07: the pharmacy bill prints from the web (react-to-print, 80 mm / A5) from the sale, its invoice totals and the
  hospital profile, so it can carry the dosage line; the A4 bill PDF stays available from the billing bill page (14-12-2026).
- W07: the counter asks POST /pharmacy/sales/quote on every cart change (200 ms after typing stops) and never adds up
  money itself; the GRN totals come from the saved draft; the GRN invoice-total check is client-side (± ₹1) (14-12-2026).
- W07: scanning is not forced (open question #30): a scan or a search both add the medicine; the API picks FEFO (14-12-2026).

- A09: one consult note and one prescription per OPD visit (no encounter / care team until A12); signed = locked by
  the service (409) and by triggers; corrections are addenda with a reason (14-12-2026).
- A09: signing is for the user linked to the visit's doctor or `emr.sign.any` (only ADMIN by default); DOCTOR's
  default list is now emr.view / write / prescribe / sign instead of `emr.*` (14-12-2026).
- A09: allergy warning reads the patient's banner alerts that mention "allerg" plus allergy groups in the setting
  `emr.allergyClasses`; allergy and duplicate warnings never block and are kept in the sign audit row. Frequency stored
  as "1-0-1" (OD / BD / TDS … converted). Details: hms-api/docs/decisions.md, coverage docs/checklists/M04.md (14-12-2026).
- W08: the consult screen saves only complete Rx lines (drug, dose, readable frequency, 1–365 days) and an ICD code
  only when it is valid, so a half-typed line never fails the autosave; the full check runs at Sign & print. What was
  typed since the last save is kept in sessionStorage for that visit (this tab only) and cleared after each save.
  Paper size (A5 / A4) is remembered per user in localStorage (a printer choice, nothing private). Repeat Rx reads the
  past visit's summary (history has no timing / route / instructions) (14-12-2026).
- W08: the consult screen shows its own patient strip (name, UHID, age / sex, doctor, alerts in red) instead of
  PatientBanner, which needs the full patient record and `patient.view`; follow-up date and advice sit in the note
  column, not a separate right column (14-12-2026).

- A11: no double allocation = bed row lock (request / admission / transfer rows locked first, always that order) +
  partial unique indexes + an occupancy CHECK; reservations expire lazily on read / allocate (no timer); deposit is
  only recorded (collected in A14); WARD_SISTER also gets `ipd.admit` so the gender override (BR-06) is hers; passes
  carry an HMAC-signed QR. Details: hms-api/docs/decisions.md, coverage docs/checklists/M03.md (15-12-2026).

- W10: the deposit is shown and recorded (request, admit form, A5 slip "pay at billing"); collecting it waits for
  A14 (IP account). Admin Wards / Rooms / Beds appear in the menu only with `ipd.master.manage`; with `ipd.view` they
  open read-only by URL (15-12-2026).

## Open questions (spec or client)
| # | Step | Question | Status |
|---|------|----------|--------|
| 1 | S00 | BUILD_PLAN.md was generated from the tracker page "HMS Solo Build.html", not the Project doc claude/hms-solo-build-prompts.md. Replace it with the Project doc if they differ. | open |
| 2 | S00 | docs/specs/M01..M12 are still placeholders (S00 text says to add all spec text). Needed from A05 (M01) and A06 (M02). | M01 filled in A05 (ae6a4a5), M02 in A06; M03..M12 still placeholders |
| 3 | A03 | The permission catalog (~110 codes in hms-api/src/modules/auth/catalog.ts) and the default role mapping are a first version written from module names, not from the specs. Review them against M01..M12 when the specs arrive; changes are a seed re-run (upserts). | open |
| 4 | A04 | GST on hospital services: the demo rate list uses 0 % (healthcare exempt) for clinical services and 18 % for a few non-clinical extras (TV, attendant bed, cosmetic procedures). Confirm the rates and HSN/SAC codes with the client's CA before go-live. | open |
| 5 | A05 | Spec edge case "no mobile (elderly, poor): mobile may be blank with a reason". A05 requires the mobile. Allow blank + reason (and how does search / SMS behave then)? | open |
| 6 | A05 | Encrypt the patient mobile at rest? Stored as plain 10 digits now (needed for exact search and the duplicate check). | open |
| 7 | A05 | Spec asks for phonetic name matching tuned for Indian names (Mohd / Mohammad). A05 uses trigram similarity only; add a phonetic step later? | open |
| 8 | A05 | Spec workflows not in the build plan yet: change requests for sensitive fields (BR-04), MRD merge approval + unmerge (BR-09, TC-11), emergency registration (BR-13, TC-12). Which step builds them? | open |
| 9 | A05 | An age-only registration repeating an existing patient scores 78 (estimated DOB = year match only), so it is a "possible" match and not blocked. Spec-faithful; confirm this is wanted. | open |
| 10 | W04 | Hindi texts for the patient screens were written by the agent; have a Hindi reader review them (and the earlier screens). | open |
| 11 | W04 | Spec W1-W5 parts not built yet: merge request to MRD, photo capture, ABHA (A25), pincode auto-fill (no pincode master), emergency registration (W6), quick filters and counter status bar, WhatsApp e-card. Which steps take them? | open |
| 12 | A06 | Spec BR-10 gives free follow-up days per department; A06 uses each doctor's followUpDays and followUpFee (may be ₹0). Keep per doctor, or add department days? | open |
| 13 | A06 | M02 parts not in any step yet: schedule approval workflow (BR-03), HR / OT auto-blocks (BR-04), walk-in quota + interleave (BR-05, TC-09), skip / recall / hold / review lanes (BR-08/09), cancel cutoff + refunds (BR-11, with A07), session close (BR-14), teleconsult (BR-15), no-show advance payment (BR-17), doctor-delay SMS (BR-18), manual queue jump (BR-20), referrals, follow-up reminders, appointment / visit numbers. Which steps take them? | open |
| 14 | A06 | Merged patient booking: spec TC-19 books on the survivor silently; A06 answers 409 PATIENT_MERGED with the survivor so the screen switches. OK? | open |
| 15 | W05 | Reschedule takes no reason (the API's PATCH has none; the audit keeps the old time). The step text says "cancel / reschedule with reason": add a reason to reschedule? | open |
| 16 | W05 | OPD Hindi texts were written by the agent (with #10). | open |
| 18 | A07 | Charges of visits that end as no-show stay OPEN (the cashier can leave them unbilled). Cancel them in the OPD day-end job? | open |
| 19 | A07 | Spec discount matrix (W6: amount and %, billing manager ≤ 5 % / ₹5k, MS ≤ 15 % / ₹50k, CFO above, auto-routing, rule-based scheme discounts without approval) vs A07's one % limit per role (`billing.discountLimitBp`) and any approver whose limit covers it. Enough for now? | open |
| 20 | A07 | BR-01: a manual line needs a separate permission + reason. A07 lets anyone with `billing.create` add rate-list services (no free-text lines). Add `billing.charge.manual`? | open |
| 21 | A07 | Refund limit: spec "paid − billed" (IP deposits); A07 allows up to what is left of each payment, and a partial refund does not change the bill's due (net − paid). OK for OP? | open |
| 22 | A07 | GST on the bill is split CGST / SGST (same state). Inter-state corporate bills need IGST and the buyer's GSTIN: which step? | open |
| 23 | A07 | Not built: UPI gateway / card terminal confirmation (PAYMENT_NOT_CONFIRMED, BR-05), payment.received event releasing lab / radiology, WhatsApp receipt, corporate credit bills (CREDIT_LIMIT). Which steps? | open |
| 24 | A07 | Validation errors are 422 VALIDATION_FAILED (A02 convention); the M08 spec table says 400. Keep 422? | open |
| 25 | W06 | Printing uses the API PDFs (A4 bill, receipt on the paper setting) instead of react-to-print layouts as hms-web CLAUDE.md says. OK, or build print layouts in the web app too? | open |
| 26 | W06 | W1 wireframe: the counter only deselects order lines; adding a service needs a separate permission (see #20). W06 lets anyone with `billing.create` add rate-list services, as the step text says. | open |
| 27 | W06 | Payer choice at the counter (corporate / scheme credit bill) is not on the screen; every OP bill is CASH (the API default). Which step adds it (with #23)? | open |
| 28 | A08 | M05 parts not in A08: Rx queue / verify / query / substitution (needs the EMR e-Rx, A09 / A13), IP dispensing and ward indents, cart fill, discharge returns, transfers between stores, cold chain, recall, Schedule X / NDPS registers and double sign, reorder → purchase request (M11), labels PDF, counselling. Which steps take them? | open |
| 29 | A08 | BATCH_MISMATCH is 422 (step text); the M05 error table says 409. Keep 422? | open |
| 30 | A08 | Spec BR-05 "every pack scanned": A08 checks a scanned or chosen batch but does not force a scan (FEFO picks when none is sent). Force scanning in W07 (or by a setting)? W07: not forced, and the counter does not send `scannedBatchNo` yet (a product barcode carries no batch); a pack-check scan (batch printed on the pack) needs a decision. | open |
| 31 | A08 | Selling below MRP: `pharmacy.discount` + at most `pharmacy.maxDiscountBp` (10 %), no approval flow; spec BR-06 wants approval above the limit and category discounts. Enough for now? | open |
| 32 | A08 | Short-expiry GRN lines (< 180 days, setting) are refused; spec BR-17 / TC-19 allow "approval / reject". Stock adjustments need a reason only; BR-18 wants approval above a value. Add approvals later? | open |
| 33 | A08 | Returned units marked `restock: false` (damaged) are credited but not put back; no quarantine store yet. Cold-chain return checks (TC-13): later. | open |
| 34 | A08 | Schedule X sales are refused (422 SCHEDULE_X_NOT_SUPPORTED) until an X / NDPS register exists. OK? | open |
| 35 | A08 | PHARMACIST got `stock.master` (add / change drugs and suppliers) besides STORE_KEEPER. Right for the client? | open |
| 36 | W07 | GRN invoice-total check allows a difference under ₹1 (the supplier's round-off). Some suppliers round differently or add freight / cash discount: need extra charges on a GRN? | open |
| 37 | W07 | Dosage quick words are fixed Hindi text (1-0-1, खाने के बाद …). Spec W2 also wants morning / afternoon / night icons and WhatsApp reminders: later step? | open |
| 38 | A09 | Rx number is `RX/2026-27/000001` (per financial year, like every other number); spec "Numbers & formats" says `RX-YYMMDD-SEQ5` (daily reset). Keep the yearly series? | open |
| 39 | A09 | No allergy table yet (spec allergy entity: category, severity, NKDA / unknown status): the warning matches banner alerts by text. When do structured allergies + ALLERGY_STATUS_REQUIRED come (A12 / A13)? | open |
| 40 | A09 | Who besides ADMIN may sign another doctor's OPD note / Rx (`emr.sign.any`): HOD? A covering consultant? | open |
| 41 | W08 | The menu item "Medical records" (/emr) is still "coming soon": the consultation opens from the doctor desk. Is a patient-record search page (all visits, notes, prescriptions) wanted, and in which step? | open |
| 42 | W08 | Complaint chips (fever, cough …) and Hindi advice phrases are a fixed list in the screen. Should each hospital (or doctor) edit them in settings? | open |
| 43 | A11 | Invalid status changes answer 409 `INVALID_STATE` (the M03 spec's error table); the A11 step text says INVALID_STATUS (the OPD code). Keep the spec's code? | open |
| 44 | A11 | Numbers: `IP/2026-27/000001` and `TRF/2026-27/000001` (per financial year, like every series); the spec shows `IP-26-018442` and `TRF-YYMMDD-SEQ4`. Keep? | open |
| 45 | A11 | Deposit is recorded (amount to ask for), not collected: collection against an IP account comes with A14. The step text says "deposit collected through billing (A07 payment with an IP account)". OK to wait for A14? | open |
| 46 | A11 | Default IPD roles (hms-api/docs/decisions.md): WARD_SISTER admits and overrides the gender rule; RECEPTIONIST admits and issues passes; transfer override and ward / bed masters are ADMIN only. Right for the client (bed manager / MS roles)? | open |
| 47 | A11 | Spec states folded in: bed DISCHARGE_PENDING / VACATED (= CLEANING not started) and admission CLEARANCES / BILL_CLEARED (= DISCHARGE_ADVISED + checklist). Waitlist levels ER boarding / ICU step-down are not their own priorities yet. OK? | open |
| 48 | A11 | Not built in A11: events to billing / pharmacy (pull functions `bedTimeline`, `currentLocation` instead), SMS to family, 60-min clearance alerts, boarding clock, room-rent limit (A15), census, wristband (W10). Which steps? | open |
| 17 | W05 | Check later: is the TV display readable from 5 m on a 32-inch TV (W05 acceptance)? W05 was marked done without it, at the developer's request. Sizes follow the screen since hms-web dd1d66f (1080p 32-inch: token ≈ 10 / 5 / 3.5 cm for 1 / 4 / 12 doctors); verified in screenshots only. Open a display set-up link on a real TV, full screen, look from 5 m. | open (deferred) |
| 49 | W10 | Pass code: printed as a Code 128 barcode of the signed pass text (JsBarcode is the only code library in the stack); a QR is shorter and easier to scan. Add a QR library (e.g. `qrcode`)? Only `PassCode` in hms-web/src/features/ipd/PassesCard.tsx changes. | open |
| 50 | W10 | No gate scan screen yet (POST /ipd/passes/scan + gate log exist in the API). Which step builds it: a security-desk screen in a later IPD / ER step? | open |
| 51 | W10 | POST /ipd/admissions took about 5 s on the dev branch (Neon far away; one transaction with many statements). Fine for the desk, but worth profiling in hms-api (fewer round trips) before go-live. | open |
| 52 | W10 | Bed board legend uses colour + pattern (striped cleaning, crossed blocked, dotted reserved, dashed away, double border discharge advised). Confirm with the ward staff; spec wireframe colours may differ. | open |

## Notes for the next session
- W10: Playwright e2e/ipd.spec.ts leaves on dev per run: one ward "E2E…" with 2 beds, one patient ("Ipd…") and one
  discharged admission. Its waits after a save are 30 s (dev Neon is slow). The hms-api dev server was started by the
  agent for the handoff and e2e (stopped at W10 close-out).
- A11: hms-api tests run 15-12-2026: ipd + patient + numbering + settings + auth + masters 120/120; then ipd + openapi
  (after adding the doctor transfer) 29/30 with one test-helper code collision, fixed (counter), ipd 21/21. The full
  suite at close-out: 38 files, 372/372 (37.4 min). W10 needs `pnpm -C hms-web api:gen` first.
- W08 Playwright (e2e/emr.spec.ts) leaves on dev per run: one patient ("Emre…"), one completed OPD visit with vitals,
  a signed note and a signed prescription (uses an RX number). It needs an OPD session today for the first doctor
  (opd.spec.ts makes one) and may call earlier waiting tokens of today first.
- Full hms-api suite run at W08 close-out (14-12-2026, 77 min): 337/340. The 3 failures were Neon connection drops
  (numbering "200 concurrent calls": Connection terminated after 37 min; stock reports: 60 s timeout; stock ledger:
  500 "[object ErrorEvent]"); rerun of numbering.test.ts + stock.test.ts: 17/17 in 5.4 min. The Neon test branch is
  slow at times: if a full run drags, rerun only the failed files.
- W07 close-out: the billing Playwright flow (W06) failed 3 times on 14-12-2026 at different early steps (receipt wait,
  "Cannot reach the server" at OPD check-in, registration form not loading) while the dev API was slow (health 1.9 s,
  one run 15 min); none of those screens changed in W07. Rerun `pnpm -C hms-web e2e e2e/billing.spec.ts` when the
  machine is quiet; pharmacy, masters and smoke flows passed.
- W07 Playwright leaves on dev per run: one "E2E Pharma …" supplier, three "E2E Tablet …" items (barcodes 89…),
  one final GRN, one paid PH sale, one closed shift.
- hms-web tests now wait 3 s in findBy / waitFor and allow 15 s per test (src/test/setup.ts, vitest.config.ts):
  full parallel runs were timing out at the 1 s / 5 s defaults.
- A08 test runs: the targeted run (83 tests, 15 min) hit a Neon connection drop (one test hung 105 s, the next lost
  its connection); the pharmacy file alone passed 14/14 right after. A full run on 13/14-12-2026 was spoiled by
  Windows standby (00:18-08:55: one test "ran" 8.6 h, then every OPD test failed); the rerun on 14-12-2026 passed
  315/315 in 23.8 min. Keep the laptop awake during full runs (or run them at D01 in CI). Stock transactions use a 60 s
  limit (`STOCK_TX`).
- W06 (billing screens): the cashier must open a shift first (`POST /billing/shifts`); every money POST needs an
  Idempotency-Key made when the form opens; amounts are paise; totals come from the API (never compute them in the web).
  Dev has the billing tables, new permissions, the CASH payer type and the CN series (`pnpm db:seed` run 11-12-2026).
- A07 sample bill PDF for the eye check (sample data, nothing written to dev):
  C:\Users\HP\AppData\Local\Temp\claude\s\844516901794\scratchpad\sample-bill.pdf (scratchpad, may be cleared).
- A full hms-api test run now takes ~22 min (271 tests). On 13-12-2026 a first run hit Neon connection drops and
  10 s transaction timeouts; billing writes now read the full bill after commit to keep transactions short.
- Dev login for the web app: `admin` / ADMIN_PASSWORD from hms-api/.env. Playwright keeps a user `e2e.reception`
  (RECEPTIONIST) on the dev branch; `pnpm -C hms-web e2e` needs E2E_ADMIN_USERNAME / E2E_ADMIN_PASSWORD.
- New module screens: replace the "coming soon" entry in hms-web src/app/layout/menu.ts (comingSoon false + route),
  use DataTable / PageHeader / EmptyState / ErrorState, guard with RequirePermission, and add en + hi texts.
- Demo masters are on dev (`pnpm -C hms-api db:seed:demo`, safe to rerun). The W03 e2e flow leaves deactivated
  `E2E-*` masters on dev (unique per run); harmless, hidden from pickers.
- Admin screens: pickers use `/options` with limit 50 (fine for ~12 departments / categories); a hospital with more
  than 50 needs a searchable picker. The doctor login picker filters the first 100 matching users by the DOCTOR role.
- A local hms-web `.env` with VITE_HOSPITAL_NAME is now ignored and can be deleted.
- Hospital logo: only `logoFileKey` exists; the upload endpoint (lib/storage) is still to do.
- Protect new routes with requireAuth() + requirePermission('<code>'); add any new permission codes to catalog.ts
  and re-run `pnpm db:seed`.
- Every hms-api test run resets the Neon test branch; the agent must ask before each run (or the developer runs it).
  A full run now takes 10-13 min (194 tests over the network; 12.6 min on 10-12-2026).
- W04: the patient endpoints are in "API ready for web"; a 409 DUPLICATE_SUSPECTED is retried with the same
  Idempotency-Key plus `duplicateOverride.reason`. Spec coverage and the "later" items: hms-api/docs/checklists/M01.md.
- W04 Playwright: `patients.spec.ts` registers one patient per run on dev (unique "Etoe…" surname; 2 so far). When all
  flows run in parallel, admin sign-in sometimes takes > 5 s and auth / masters flows time out; they pass alone.
- hms-web bundle is now 1.2 MB (358 kB gzip) after W04: add route-level code splitting (React Router lazy) soon.
- Dev holds 4 fake smoke patients (`UHID/2026-27/000001`–`000004`, "Smoke Test Patient", some merged); harmless.
- To give another role sensitive edits or merge: add `patient.edit_sensitive` / `patient.merge` in catalog.ts and
  re-run `pnpm db:seed`.
- D01 to-do from G1: give the Neon pool a query / connection time limit (a dropped connection hung a request for
  4 min); Neon dropped connections and slowed the test run to 31 min on 07-12-2026 (usual 7-12 min). Two check runs
  failed on that; the third (same code) was green in 10.7 min.
- The G1 scratch clone sits in the session scratchpad and can be deleted; it is not part of the workspace.
- hms-web build: one 941 kB chunk (291 kB gzip) triggers Vite's size warning; add route-level code splitting (React
  Router `lazy`) when module screens arrive. Inter has no Devanagari glyphs, so Hindi uses the system font; consider Noto Sans Devanagari later.
- Jobs run in-process with setImmediate: not safe on serverless; revisit in D01.
- A06: run `pnpm -C hms-api db:seed` once on dev so RECEPTIONIST / DOCTOR / NURSE get the new OPD permissions
  (ADMIN has all). The opd migration is already applied to dev. No OPD demo schedules exist yet: add some through
  the API (or the W05 screens) to try booking.
- A06 tests: OPD tests write patients straight to patient_patients (registration is covered in patient.test.ts).
  Neon was slow on 10/11-12-2026: full runs took 37 and 24 min with dropped connections and 11-15 s transactions;
  the green evidence is the 28 other files in run 2 (223 tests) plus the OPD files alone after the test fixes
  (37 tests, 3.7 min), same app code.
- Day-end needs a scheduled caller (D01 cron) with a user or service identity that has opd.token.manage.
- Pace is still the 40 h/week default; set the real one with `node scripts/plan.mjs config hours <n>`.
- Reminders R02 (demo contacts) and R03 (the client's paper forms) are still due.
- W05 deferred acceptance point (open question #17): "display readable from 5 metres on a 32-inch TV". Since hms-web dd1d66f the TV sizes
  follow the screen (1, 2, 2×2, 3×2, 3×3, 4×3 cards): on a 1080p 32-inch TV the now-serving token is about 10 cm tall
  for 1 doctor, 5 cm for 4, 3.5 cm for 12; the next tokens about a third of that. Checked in 1920×1080 screenshots only;
  W05 is marked done; the developer checks on a real TV at 5 m later (if too small, raise the shares in DisplayPage). "Check-in to printed token under 30 s": the e2e shows the slip with Print
  focused within 5 s of the check-in click; the browser print dialog itself was not timed.
- W05 e2e (`e2e/opd.spec.ts`) leaves on dev per run: one "Etoe…" patient, one appointment + visit, one TV display
  ("E2E TV …"); the all-day session (00:00-23:55, 5 min) for the first doctor on that weekday is reused. Four runs so far.
  One early run failed at booking with no message; the test now prints the booking error if it happens again.
- 11-12-2026: the dev admin password was reset to ADMIN_PASSWORD in hms-api/.env (lock cleared, sessions revoked) at the
  developer's request; the .env value and the database agree again.
- hms-web `pnpm test`: with the dev servers running, 5-6 older tests sometimes hit the 5 s timeout in the parallel run
  (they pass alone and with `--maxWorkers=3`); the close-out run was 142/142. Cap the workers if it keeps happening.
- W06 e2e (`e2e/billing.spec.ts`) leaves on dev per run: one "Ebil…" patient, one walk-in visit, one bill with one cash
  payment and one closed admin shift (an open admin shift from an earlier run is closed first). Waits are 15 s because
  dev answered slowly on 13-12-2026 (sign-in ≈ 6 s).
- hms-web `pnpm test` on 13-12-2026: the default parallel run had 5-10 older tests time out at 5 s (also without the new
  billing tests); `vitest run --maxWorkers=2` is 152/152. Cap the workers in vitest config if it keeps happening.
- hms-web NumberingPage live preview ignores `shortFy` (found at the A07 handoff): small fix, not done yet.
- hms-api close-out run 13-12-2026 (W06): 278/279 in 21.7 min; the one failure was `collectPayment` in the cashier-shift
  test hitting Prisma's 10 s interactive-transaction limit (10.4 s) on a slow Neon test branch (same test green in the
  targeted run that day and in A07's run). Code unchanged by W06. Risk for D01: payment transactions on a slow database;
  consider fewer round trips inside collectPayment or a higher transaction timeout with a pool time limit.
