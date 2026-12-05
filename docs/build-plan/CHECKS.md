# CHECKS: what "done" means

plan.mjs reads the "Every week" list from this file for `node scripts/plan.mjs week`.

## Every session (close-out)
- [ ] lint, typecheck and test pass in every repo the session touched (build too for hms-web), output pasted
- [ ] Each acceptance point of the step: met / not met, with evidence (test name, screenshot, URL)
- [ ] PROGRESS.md updated: Now, Done log, API ready for web, decisions, open questions, notes for the next session
- [ ] `node scripts/plan.mjs set <ID> ...` run, then `node scripts/plan.mjs check` shows no errors
- [ ] Commits made separately per repo and pushed

## Every step
A step is done only when **every** acceptance point in its prompt is met. Partly done = still doing.
Money, stock, numbering, auth and permission rules: no test, not done.

## Every API module
`hms-api/docs/checklists/Mxx.md`: every rule (BR-xx) and test case (TC-xx) of the spec, next to the test
that proves it. An empty cell means not done.

## Phase exit demos
Do the demo yourself with seed data, once in Hindi. Phase 0 runs on localhost; from Phase 1 (after D01) use the
**deployed URL**. Write the result in PROGRESS.md under Decisions ("Phase N demo passed DD-MM-YYYY"), tag, then show the client.

### Phase 0 → v0.1.0 (step G1, platform gate, on localhost)
- [ ] Fresh clone of both repos + pnpm install + .env files + db:deploy + db:seed + pnpm dev: the app works
- [ ] `pnpm check` at the workspace root passes (lint, typecheck, tests in both repos, web build)
- [ ] Admin logs in; wrong password 5 times locks the account; refresh works after the access token expires (1-minute token in dev)
- [ ] Receptionist and admin see different menus
- [ ] Admin sets hospital profile, a department, a doctor and a service with GST, without touching the database
- [ ] Tests ran only against the Neon test branch; the dev branch data is untouched

### Phase 1 → v0.2.0 (includes D01: going online)
- [ ] Production URL works: login, masters, patients and OPD load; a PR gets a preview URL
- [ ] CI green on main in both repos; a PR with a failing test cannot be merged
- [ ] Last night's backup file is in R2; a restore into a new Neon branch worked (time noted)
- [ ] A walk-in patient is registered with the keyboard only in under 60 seconds
- [ ] Same mobile + similar name shows the duplicate warning
- [ ] Search by UHID, mobile and part of the name finds the patient
- [ ] Book → check-in → token slip printed (80 mm) in under 30 seconds
- [ ] Doctor calls next; the TV page shows the token, readable from 5 metres
- [ ] Two check-ins at the same moment get different token numbers

### Phase 2 → v0.3.0
- [ ] OPD visit → consultation charge appears → bill → cash → receipt in under 45 seconds; a double-click makes one payment
- [ ] Doctor: vitals, note, Rx in 1-0-1, sign and print in under 2 minutes; a page refresh loses nothing
- [ ] GRN of 3 items, then a sale with the scanner in under 60 seconds
- [ ] An expired batch cannot be sold; a price above MRP is refused
- [ ] Cashier shift close: expected equals counted for the day's test data
- [ ] Cancel and refund ask for a reason; the audit trail shows who and when

### Phase 3 → v0.4.0
- [ ] Admit with deposit; the bed shows occupied; the same bed cannot be given twice
- [ ] Medication order → pharmacist verifies → dispensed → nurse gives the dose by wristband + drug scan in under 20 seconds
- [ ] Scanning the wrong patient's wristband is refused
- [ ] Daily bed charges post once per day; discharge bill = sum of charge lines − adjustments; refund ≤ deposits
- [ ] Discharge is blocked until pharmacy returns, billing and discharge summary are cleared
- [ ] One cashless case: pre-auth → approval → split bill → settlement entry

### Phase 4 → v0.5.0
- [ ] Production runs on the India VPS; nightly backup and a timed restore drill done
- [ ] Lab: order from the doctor screen → sample barcode → result from an interfaced analyzer → authorise → report in the EMR
- [ ] A critical value cannot be released without a call log
- [ ] Radiology: X-ray ordered → images in Orthanc → report signed → visible in the EMR
- [ ] A USG for a pregnant patient cannot start until Form F is complete

### Phase 5 → v0.6.0
- [ ] Unknown patient registered and triaged in under 2 minutes; MLC numbers have no gaps
- [ ] OT: incision time cannot be recorded before time-out; a count mismatch blocks sign-out; an implant is charged once
- [ ] ICU: hourly flowsheet entry in under 1 minute; SOFA and GCS match the spec's examples

### Phase 6 → v0.7.0
- [ ] PR → PO → GRN → invoice 3-way match works; a mismatch blocks payment approval
- [ ] A ward roster for a month is published with rule warnings visible
- [ ] One month of payroll: the maker cannot approve their own run; payslips and bank file generated
- [ ] Doctor payout equals the billing data for the sample month

### Phase 7 → v0.8.0
- [ ] Daily MIS totals equal the source modules (collections, census, pharmacy)
- [ ] An HOD sees only their own department
- [ ] ABHA link and record sharing pass in the ABDM sandbox
- [ ] A patient logs in to the portal with OTP and sees a report and a bill; Lighthouse ≥ 90 on mobile
- [ ] SMS, WhatsApp and email test messages arrive exactly once each

### Phase 8 → v1.0.0
- [ ] No open P1 / P2 bugs; UAT signed by every department head
- [ ] Restore drill on production done and timed; key screens under 1 second with a year of data
- [ ] Go-live checklist 100%; hypercare log running

## Every week
- [ ] Run `node scripts/plan.mjs week` and read ahead/behind and the forecast date
- [ ] Before D01: `pnpm check` passes at the workspace root · From D01 on: CI is green on main in every repo
- [ ] Last night's backup file exists in R2 (from D01 on)
- [ ] Open questions older than a week: chase the client
- [ ] Every second week: 15-minute demo to the doctor / receptionist; write their feedback as open questions
- [ ] Sync the tracker page (`node scripts/plan.mjs board`)
- [ ] Look at next week's steps; fill any spec or reminder that is due

## Every month
- [ ] Restore drill, timed (from D01 on)
- [ ] `pnpm audit` in every repo
- [ ] Ask Claude Code to review the month's changes to money, stock, numbering and auth code
- [ ] Re-estimate: if a phase runs more than 30% over, cut scope inside steps, not tests
