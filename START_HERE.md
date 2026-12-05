# HMS build: start here (platform first)

**Approach:** build the software platform first, on your laptop, with only Node, pnpm, Git, Claude Code and a Neon
database. No Docker. No CI, hosting, error tracking, file storage service or backups yet: those come in one step
(D01) at the end of Phase 1, when there is something worth putting online. The architecture then grows on top of
the platform: every module plugs into the same core (auth, permissions, audit, numbering, money, masters, UI shell).

---

## What is in this pack

```
hms/                         ← workspace root: always run claude from here
  START_HERE.md              this file
  CLAUDE.md                  rules for Claude Code across both repos (+ shortcuts: resume, go, close-out, week, where)
  PROGRESS.md                session log the agent keeps (Now, Done log, API ready for web, questions)
  package.json               pnpm dev / check / plan from the root
  .gitignore                 keeps hms-api/, hms-web/ out of the workspace repo
  docs/build-plan/
    steps.json               the 56 steps: deps, estimate, status, dates, history (change only with plan.mjs)
    PLATFORM_FIRST.md        newer prompts for A01, W01, A02, G1, D01 + handoff + hms-api CLAUDE.md (no Docker)
    CHECKS.md                what "done" means: session, step, module, phase, week, month
    BUILD_PLAN.md            ← YOU ADD THIS (the prompt pack), see Step 4
  docs/specs/M01..M12.md     spec text goes here before each phase (placeholders with links for now)
  scripts/plan.mjs           the tracker (plain Node, nothing to install)
```

---

## Part A · Set up once (half a day)

**Step 1 · Install the tools**
- Node.js 22 (22.12 or newer), via nvm (nvm-windows on Windows)
- pnpm: `corepack enable` then `pnpm -v`
- Git, VS Code, Claude Code
- That's all. No Docker.

**Step 2 · Create the database (Neon)**
1. Sign up at neon.com and create a project called `hms` in the region closest to India.
2. In the project, create two branches: `dev` (your daily work) and `test` (only for automated tests; they wipe it).
   Leave the default `main` branch alone. It becomes production in D01.
3. For each branch, open **Connect** and copy two strings:
   - **pooled** (the host name contains `-pooler`): the app uses it
   - **direct** (no `-pooler`): migrations use it
   Keep these 4 strings somewhere safe. The agent asks for them in A01. Never commit them.

**Step 3 · Create the repos**
On GitHub, create 3 private, empty repos: `hms-workspace`, `hms-api`, `hms-web`.

**Step 4 · Make the workspace**
```
unzip hms-workspace-pack.zip            → gives you the hms/ folder
cd hms
git clone <url-of-hms-api> hms-api
git clone <url-of-hms-web> hms-web
```
- Save the Project doc **`claude/hms-solo-build-prompts.md`** as **`docs/build-plan/BUILD_PLAN.md`**.
- Set your real pace: `node scripts/plan.mjs config hours 25` (40 = full-time).
- Run `node scripts/plan.mjs check`. Only warnings about empty specs and due reminders are expected.
- `git init`, commit, push to `hms-workspace`.

---

## Part B · Build the platform (Phase 0), one step per session

**Every session follows the same loop:**
```
cd hms
claude
resume            ← agent reads CLAUDE.md + PROGRESS.md, runs plan.mjs, recommends the next step
go A01            ← shows the prompt, sets the step to "doing", gives you its plan
ok                ← after you read the plan; then answer its questions while it works
close-out         ← tests, acceptance points met / not met, PROGRESS.md, plan.mjs set ... done, commit messages
```
Then **you** do the "You check" item below yourself and commit / push. If a check fails, the step stays "doing".
Before a web step that follows an API step, type `handoff <API-ID>` first.

| # | Step | What gets built | You check (yourself) |
|---|---|---|---|
| 5 | **S00** | workspace wiring | `node scripts/plan.mjs` works; `git -C hms-api status` and `git -C hms-web status` work |
| 6 | **A01** | API base on Neon (you paste the 4 strings) | http://localhost:4000/api/v1/health shows `"db":"ok"`; `pnpm -C hms-api test` passes |
| 7 | **W01** | web base (React, Tailwind, shadcn, en/hi) | http://localhost:5173 shows the placeholder page; the en/hi toggle works |
| 8 | **A02** | core libraries: errors, logs, audit, idempotency, numbering, money, time, OpenAPI | http://localhost:4000/api/v1/docs opens; ask "explain lib/numbering.ts simply" and make sure you understand it |
| 9 | **A03** | login, refresh, lockout, roles, permissions, user admin API | in Swagger: log in as admin; 5 wrong passwords lock the account |
| 10 | **W02** | app shell, login page, base components, user admin screen | log in on the browser; create a receptionist; log in as them: the menu is different |
| 11 | **A04** | masters (hospital, departments, doctors, services), settings, numbering formats + demo seed | seed loads 12 departments, 20 doctors, ~150 services |
| 12 | **W03** | master and settings screens | set up hospital profile, a department, a doctor and a service with GST from the UI only |
| 13 | **G1** | platform gate | fresh-clone test passes; `pnpm check` passes; agent's 6-item report all pass; tag `v0.1.0` |

**Timing (full-time):** week 1 S00 to W01 and start A02 · week 2 A02, A03 · week 3 W02, A04 · week 4 W03, G1.
At 25 h/week it is about 5½ weeks. `node scripts/plan.mjs list 0` shows your dates.

---

## Part C · What comes after the platform

| # | Phase | Steps | Before you start |
|---|---|---|---|
| 14 | 1 Registration + OPD | A05 W04 A06 W05 | fill `docs/specs/M01.md`, `M02.md` with the spec text |
| 15 | **Go online (end of Phase 1)** | **D01** | create Vercel, Cloudflare (R2), Sentry accounts. D01 adds CI, hosting, error tracking, file storage and nightly backups, all in one step. Now you have a URL for client demos. |
| 16 | 2 Billing, medical store, OPD EMR | A07 W06 A08 W07 A09 W08 | specs M08, M05, M04; GST codes confirmed by the client's CA |
| 17 | 3 Inpatient | A11 … W14 | spec M03; insurance desk rules |
| 18 | 4 Diagnostics | D02 A16 W15 A17 A18 W16 | production server + hospital gateway (D02); analyzer manuals |
| 19 | 5 ER, OT, ICU | A19 … W19 | spec M09 |
| 20 | 6 Back office | A22 … W22 | specs M11, M10; payroll data |
| 21 | 7 Reports, ABDM, portal, SMS | A10 W09 A25 W23 N01 A26 | spec M12; ABDM sandbox; DLT registration started 6 weeks earlier |
| 22 | 8 Testing + go-live | Q01 G2 | hardware ordered |

`plan.mjs` reminds you about each "before you start" item when it falls due (`node scripts/plan.mjs remind`).

---

## How to track

**One rule: the repo is the truth.**

| Where | Updated by | When | Job |
|---|---|---|---|
| `docs/build-plan/steps.json` (via plan.mjs) | the agent, in close-out | end of every session | status of all 56 steps, start/done dates, history |
| `PROGRESS.md` | the agent | end of every session | what was delivered, endpoints ready for web, decisions, open questions, notes for next time |
| Tracker page "HMS Solo Build" | you, or ask Claude | once a week | the shared view for the client or a teammate |
| Git tags | you | end of each phase | v0.1.0 … v1.0.0 |

```
node scripts/plan.mjs              where am I: %, phase bars, doing / ready / blocked, ahead or behind, forecast, reminders
node scripts/plan.mjs show A02     one step: deps, estimate, planned dates, spec link, and its prompt
node scripts/plan.mjs set A02 done "core libs + 41 tests"
node scripts/plan.mjs list 0       the platform steps with planned dates
node scripts/plan.mjs week         weekly review
node scripts/plan.mjs check        consistency check
node scripts/plan.mjs board        one line to sync the tracker page
node scripts/plan.mjs remind       lead-time reminders  ·  remind done R03
```

**Ahead or behind:** every step has an estimate in full-time weeks (82 in total). plan.mjs adds up the estimates of
the steps you finished (half for the step in progress) and compares that with the time since you started, at your
hours per week. Less than 1 week behind is on track; 1 to 3 weeks, watch it; more than 3, re-plan by cutting scope
inside steps (never the tests). After two plan-weeks it shows your real speed and a forecast go-live date.

**Sync the tracker page:** run `node scripts/plan.mjs board`, paste the line into a chat in this Claude Project and
say "update the board".

---

## How to check (so "done" really means done)

| Level | The check | Who |
|---|---|---|
| Every session | close-out: lint + typecheck + test (+ build for web) green, pasted; each acceptance point met / not met with evidence | agent runs it, you read it |
| Every step | the "You check" item above, done by you; `set done` only when every acceptance point is met | you |
| Every API module | `docs/checklists/Mxx.md` maps every spec rule and test case to a test name | agent writes it, you skim it |
| Every phase | the exit demo in CHECKS.md (Phase 0 on localhost, later phases on the live URL); then tag; then show the client | you |
| Every week (30 min) | `plan.mjs week`; `pnpm check` passes (CI from D01 on); open questions; sync the page; plan next week | you |
| Every month | Claude Code reviews the month's changes to money, stock, numbering and auth; from D01: a timed restore drill | you |

## Stop-and-think signals
- A step takes more than 2× its estimate (plan.mjs flags it in red): split it, or ask Claude to explain what is stuck.
- More than 3 weeks behind.
- Tests failing for more than a day.
- More than 5 open questions waiting for the client.
- You are about to merge code you cannot explain. Don't.
