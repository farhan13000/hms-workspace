#!/usr/bin/env node
/*
  HMS build tracker. No dependencies; needs Node 18+ (you have 22).
  Run from the workspace root (hms/):   node scripts/plan.mjs help

  Source of truth:
    docs/build-plan/steps.json   steps, dependencies, estimates, status, history  (change ONLY with this script)
    docs/build-plan/BUILD_PLAN.md   the prompt pack (step prompts + session prompts)
*/
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const F = {
  plan: join(ROOT, 'docs', 'build-plan', 'steps.json'),
  md: join(ROOT, 'docs', 'build-plan', 'BUILD_PLAN.md'),
  // sections here replace the same step / prompt in BUILD_PLAN.md (platform-first changes)
  overrides: join(ROOT, 'docs', 'build-plan', 'PLATFORM_FIRST.md'),
  checks: join(ROOT, 'docs', 'build-plan', 'CHECKS.md'),
  progress: join(ROOT, 'PROGRESS.md'),
  specs: join(ROOT, 'docs', 'specs'),
};
const STATUSES = ['todo', 'doing', 'done', 'blocked'];
const DAY = 86400000;

/* ---------- output helpers ---------- */
const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const ink = (n) => (s) => (tty ? `\x1b[${n}m${s}\x1b[0m` : String(s));
const B = ink(1), DIM = ink(2), RED = ink(31), GRN = ink(32), YEL = ink(33), BLU = ink(34), CYN = ink(36);
const rel = (f) => relative(ROOT, f).split('\\').join('/');
const pad = (s, n) => String(s).padEnd(n);
const die = (m) => { console.error(RED('✗ ') + m); process.exit(1); };
const bar = (d, n, w = 12) => { const k = n ? Math.round((d / n) * w) : 0; return GRN('█'.repeat(k)) + DIM('░'.repeat(w - k)); };
const wk = (n) => (Math.round(n * 10) / 10).toString();

/* ---------- dates: plain YYYY-MM-DD strings in the plan's time zone ---------- */
const todayIn = (tz) => process.env.PLAN_TODAY || new Date().toLocaleDateString('en-CA', { timeZone: tz });
// PLAN_TODAY=YYYY-MM-DD lets you test "what if it were that day"; history then uses that day too
const nowIso = () => (process.env.PLAN_TODAY ? `${process.env.PLAN_TODAY}T06:30:00.000Z` : new Date().toISOString());
const dateIn = (iso, tz) => new Date(iso).toLocaleDateString('en-CA', { timeZone: tz });
const toMs = (d) => Date.parse(d + 'T00:00:00Z');
const ymd = (t) => new Date(t).toISOString().slice(0, 10);
const addDays = (d, n) => ymd(toMs(d) + Math.round(n) * DAY);
const daysBetween = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
const dmy = (d) => (d ? `${d.slice(8, 10)}-${d.slice(5, 7)}-${d.slice(0, 4)}` : '—');

/* ---------- load / save ---------- */
function load() {
  if (!existsSync(F.plan)) die(`${rel(F.plan)} not found. Run this from the workspace root (hms/).`);
  try { return JSON.parse(readFileSync(F.plan, 'utf8')); }
  catch (e) { die(`${rel(F.plan)} is not valid JSON (${e.message}). Restore it from git: git checkout -- docs/build-plan/steps.json`); }
}
const save = (p) => writeFileSync(F.plan, JSON.stringify(p, null, 2) + '\n');

function getStep(p, id) {
  if (!id) die('Give a step id, e.g. A02.');
  const s = p.steps.find((x) => x.id === String(id).toUpperCase());
  if (!s) die(`Unknown step "${id}". IDs look like S00, A05, W04, D01, G1. See: node scripts/plan.mjs list`);
  return s;
}

/* ---------- derived numbers ---------- */
function ctx(p) {
  const cfg = p.config;
  const tz = cfg.timeZone || 'Asia/Kolkata';
  const today = todayIn(tz);
  const byId = Object.fromEntries(p.steps.map((s) => [s.id, s]));
  const weekDays = (7 * (cfg.fullTimeHours || 40)) / (cfg.hoursPerWeek || 40); // calendar days per plan-week
  const win = {};
  let cum = 0;
  for (const s of p.steps) { win[s.id] = { from: cum, to: cum + s.est }; cum += s.est; }
  const total = cum;
  const st = (id) => (byId[id] ? byId[id].status : 'todo');
  const isReady = (s) => s.status === 'todo' && s.deps.every((d) => st(d) === 'done');
  const at = (w) => (cfg.startDate ? addDays(cfg.startDate, w * weekDays) : null);
  // work done in plan-weeks: finished steps count fully, the step in progress counts half
  const doneWork = p.steps.reduce((a, s) => a + (s.status === 'done' ? s.est : s.status === 'doing' ? s.est / 2 : 0), 0);
  let elapsed = null, variance = null, speed = null, forecast;
  if (cfg.startDate) {
    elapsed = Math.max(0, daysBetween(cfg.startDate, today)) / weekDays;
    variance = doneWork - elapsed;
    speed = elapsed >= 2 ? doneWork / elapsed : null;
    forecast = addDays(today, ((total - doneWork) / Math.max(speed ?? 1, 0.05)) * weekDays);
  } else {
    forecast = addDays(today, total * weekDays);
  }
  return { cfg, tz, today, byId, weekDays, win, total, st, isReady, at, doneWork, elapsed, variance, speed, forecast };
}

function statusWord(s, c, width = 8) {
  const w = s.status === 'todo' && c.isReady(s) ? 'ready' : s.status;
  const t = pad(w, width);
  return { done: GRN, doing: BLU, blocked: RED, ready: CYN, todo: DIM }[w](t);
}

function ageFlag(s, c) {
  if (s.status !== 'doing' || !s.startedAt) return '';
  const age = daysBetween(s.startedAt, c.today);
  const estDays = s.est * c.weekDays;
  const txt = `since ${dmy(s.startedAt)}, ${age} day${age === 1 ? '' : 's'} (estimate ${Math.max(1, Math.round(estDays))})`;
  return age > 2 * estDays ? RED(txt + ' · over 2× estimate: split it or ask for help') : DIM(txt);
}

function reminderList(p, c) {
  return (p.reminders || []).map((r) => {
    const w = Math.max(0, (c.win[r.before]?.from ?? 0) - r.lead);
    const due = c.cfg.startDate ? addDays(c.cfg.startDate, w * c.weekDays) : null;
    // a reminder stays due until you mark it done, even after its step has started
    const open = !r.done;
    const isDue = open && (c.cfg.startDate ? due <= c.today : w < 1);
    const late = isDue && c.st(r.before) !== 'todo';
    return { ...r, due, open, isDue, late, planWeek: w };
  });
}

function scheduleLines(c) {
  const pace = `${c.cfg.hoursPerWeek} h/week` + (c.cfg.hoursPerWeek === c.cfg.fullTimeHours ? ' (full-time)' : '');
  if (!c.cfg.startDate) {
    return [
      `Schedule: not started. The plan is ${c.total} full-time weeks; at ${pace} go-live would be around ${B(dmy(c.forecast))} if you start today.`,
      DIM('  The start date is set automatically when the first step goes to "doing".' +
        (c.cfg.hoursPerWeek === c.cfg.fullTimeHours ? ' Not full-time? Set your pace: node scripts/plan.mjs config hours 25' : '')),
    ];
  }
  const v = c.variance;
  const tag = v >= -1
    ? GRN(v >= 1 ? `${wk(v)} weeks ahead` : 'on track')
    : v >= -3 ? YEL(`${wk(-v)} weeks behind · watch`) : RED(`${wk(-v)} weeks behind · re-plan`);
  return [
    `Schedule: started ${dmy(c.cfg.startDate)} at ${pace} · plan-weeks passed ${wk(c.elapsed)} · work done ${wk(c.doneWork)} of ${c.total} → ${tag}`,
    `Forecast go-live: ${B(dmy(c.forecast))}` +
      DIM(c.speed !== null ? ` (at your real speed so far: ${Math.round(c.speed * 100)}% of plan)` : ' (plan speed; your real speed shows after 2 plan-weeks)'),
  ];
}

/* ---------- prompt pack (BUILD_PLAN.md, then PLATFORM_FIRST.md on top) ---------- */
// returns { key: text } plus a hidden map of where each prompt came from; null if neither file exists
function prompts() {
  if (!existsSync(F.md) && !existsSync(F.overrides)) return null;
  const out = {};
  const from = {};
  for (const file of [F.md, F.overrides]) {
    if (!existsSync(file)) continue;
    const got = parsePack(file);
    for (const k of Object.keys(got)) { out[k] = got[k]; from[k] = rel(file); }
  }
  Object.defineProperty(out, '__from', { value: from, enumerable: false });
  return out;
}

function parsePack(file) {
  const lines = readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const secs = [];
  let cur = null, inFence = false, buf = null;
  for (const line of lines) {
    if (line.startsWith('```')) {
      if (!inFence) { inFence = true; if (cur && cur.block == null) buf = []; }
      else { inFence = false; if (buf) { cur.block = buf.join('\n'); buf = null; } }
      continue;
    }
    if (inFence) { if (buf) buf.push(line); continue; }
    if (line.startsWith('## ')) { cur = { title: line.slice(3).trim(), block: null }; secs.push(cur); }
    else if (line.startsWith('# ')) cur = null;
  }
  const out = {};
  for (const s of secs) {
    if (s.block == null) continue;
    const id = (s.title.match(/^([A-Z]\d{1,2})\s+·\s/) || [])[1];
    let key = id;
    if (!key) {
      if (/^Resume prompt/i.test(s.title)) key = 'resume';
      else if (/^Close-out/i.test(s.title)) key = 'close';
      else if (/handoff/i.test(s.title)) key = 'handoff';
      else if (/^CLAUDE\.md for the workspace/i.test(s.title)) key = 'claude-root';
      else if (/^CLAUDE\.md for hms-api/i.test(s.title)) key = 'claude-api';
      else if (/^CLAUDE\.md for hms-web/i.test(s.title)) key = 'claude-web';
      else if (/^PROGRESS\.md/i.test(s.title)) key = 'progress';
    }
    if (key && !(key in out)) out[key] = s.block;
  }
  return out;
}
const missingPack = (p) =>
  `${rel(F.md)} not found. Save the Project doc "claude/hms-solo-build-prompts.md" at that path, ` +
  `or copy the prompt from the tracker page: ${p.config.boardUrl}`;

/* ---------- PROGRESS.md ---------- */
function progressText() { return existsSync(F.progress) ? readFileSync(F.progress, 'utf8').replace(/\r\n/g, '\n') : null; }
function openQuestions(t) {
  if (t == null) return null;
  const lines = t.split('\n');
  const i = lines.findIndex((l) => /^## Open questions/i.test(l));
  if (i < 0) return [];
  const rows = [];
  for (let j = i + 1; j < lines.length && !lines[j].startsWith('## '); j++) {
    const l = lines[j].trim();
    if (!l.startsWith('|') || /^\|\s*:?-/.test(l) || /^\|\s*#\s*\|/.test(l)) continue;
    const cells = l.split('|').slice(1, -1).map((x) => x.trim());
    if (!cells.some(Boolean)) continue;
    if (/closed|done|answered|resolved/i.test(cells[cells.length - 1] || '')) continue;
    rows.push(cells);
  }
  return rows;
}
const currentStepLine = (t) => { const m = t && t.match(/Current step:\s*(.*)/); return m ? m[1].trim() : null; };

function checklistSection(title) {
  if (!existsSync(F.checks)) return [];
  const lines = readFileSync(F.checks, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const i = lines.findIndex((l) => l.startsWith('## ') && l.toLowerCase().includes(title.toLowerCase()));
  if (i < 0) return [];
  const out = [];
  for (let j = i + 1; j < lines.length && !lines[j].startsWith('## '); j++) if (/^\s*- \[ \]/.test(lines[j])) out.push(lines[j].trim());
  return out;
}

/* ---------- commands ---------- */
function cmdStatus(p) {
  const c = ctx(p);
  const N = p.steps.length;
  const done = p.steps.filter((s) => s.status === 'done').length;
  const cur = p.phases.find((ph) => p.steps.some((s) => s.phase === ph.n && s.status !== 'done'));
  console.log(B(`HMS build · ${done}/${N} steps done (${Math.round((done * 100) / N)}%)`) + DIM(` · today ${dmy(c.today)}`));
  console.log(cur ? `Now in: ${B(`Phase ${cur.n} · ${cur.name}`)}` : GRN('All 56 steps are done. Congratulations.'));
  scheduleLines(c).forEach((l) => console.log(l));
  console.log();
  for (const ph of p.phases) {
    const ss = p.steps.filter((s) => s.phase === ph.n);
    const d = ss.filter((s) => s.status === 'done').length;
    const mark = d === ss.length ? GRN(' ✓') : ph === cur ? CYN(' ◀') : '';
    console.log(`  P${ph.n} ${pad(ph.name, 32)} ${bar(d, ss.length)} ${pad(`${d}/${ss.length}`, 6)}${mark}`);
  }
  console.log();
  const doing = p.steps.filter((s) => s.status === 'doing');
  const ready = p.steps.filter(c.isReady);
  const blocked = p.steps.filter((s) => s.status === 'blocked');
  const lineOf = (s, extra = '') => `${B(s.id)} ${s.title}${extra ? '  ' + extra : ''}`;
  console.log(BLU('Doing   ') + (doing.length ? doing.map((s) => lineOf(s, ageFlag(s, c))).join('\n        ') : DIM('nothing')));
  console.log(CYN('Ready   ') + (ready.length ? ready.slice(0, 5).map((s) => lineOf(s) + laterTag(p, s)).join('\n        ') + (ready.length > 5 ? DIM(`\n        +${ready.length - 5} more`) : '') : DIM('nothing')));
  console.log(RED('Blocked ') + (blocked.length ? blocked.map((s) => lineOf(s, DIM(lastNote(p, s.id)))).join('\n        ') : DIM('nothing')));
  const next = p.steps.filter((s) => s.status === 'todo').slice(0, 5).map((s) => s.id);
  if (next.length) console.log(B('Next up ') + next.join(' → ') + DIM('  (plan order)'));
  const due = reminderList(p, c).filter((r) => r.isDue);
  if (due.length) {
    console.log();
    console.log(YEL(`Reminders due (${due.length})`));
    due.forEach((r) => console.log(`  ${B(r.id)} ${r.late ? RED(`[late: ${r.before} already started]`) : DIM(`[before ${r.before}]`)} ${r.text}`));
    console.log(DIM('  when handled: node scripts/plan.mjs remind done <R-ID>'));
  }
  const hint = doing[0] ? `node scripts/plan.mjs show ${doing[0].id}` : ready[0] ? `node scripts/plan.mjs show ${ready[0].id}   then   node scripts/plan.mjs set ${ready[0].id} doing` : '';
  if (hint) { console.log(); console.log(DIM('Next command: ') + hint); }
}

// a step can be "ready" by its dependencies but belong to a later phase in the solo order (e.g. A23 HR needs only A03)
function laterTag(p, s) {
  const cur = p.phases.find((ph) => p.steps.some((x) => x.phase === ph.n && x.status !== 'done'));
  return cur && s.phase > cur.n ? DIM(` (ready, but planned for Phase ${s.phase})`) : '';
}

function lastNote(p, id) {
  const h = [...p.history].reverse().find((x) => x.id === id && x.note);
  return h ? `· ${h.note}` : '';
}

function cmdShow(p, id) {
  const c = ctx(p);
  const s = getStep(p, id);
  const ph = p.phases.find((x) => x.n === s.phase);
  console.log(B(`${s.id} · ${s.title}`));
  console.log(`Repo: ${p.repos[s.repo] || s.repo} · Phase ${ph.n} · ${ph.name} · Status: ${statusWord(s, c, 0)}`);
  console.log(`Depends on: ${s.deps.length ? s.deps.map((d) => `${d} (${c.st(d)})`).join(', ') : 'nothing (start here)'}`);
  const cal = Math.max(1, Math.round(s.est * c.weekDays));
  console.log(`Estimate: ${s.est} full-time week${s.est === 1 ? '' : 's'} ≈ ${cal} calendar day${cal === 1 ? '' : 's'} at ${c.cfg.hoursPerWeek} h/week`);
  if (c.cfg.startDate) console.log(`Planned: ${dmy(c.at(c.win[s.id].from))} → ${dmy(c.at(c.win[s.id].to))}`);
  if (s.startedAt || s.doneAt) console.log(`Actual: started ${dmy(s.startedAt)}${s.doneAt ? `, done ${dmy(s.doneAt)}` : ''}`);
  if (s.note) console.log(`Note: ${s.note}`);
  if (s.gate) console.log(YEL(`Gate: finish only when every item passes; then tag ${ph.tag} in both repos.`));
  if (s.module) console.log(`Spec: docs/specs/${s.module}.md · ${c.cfg.specLinks?.[s.module] || ''}`);
  const notes = p.history.filter((h) => h.id === s.id && h.note).slice(-3);
  if (notes.length) console.log('Recent notes: ' + notes.map((h) => `${dmy(dateIn(h.at, c.tz))} ${h.to}: ${h.note}`).join(' | '));
  console.log();
  const P = prompts();
  if (P && P[s.id]) {
    if (P.__from[s.id] !== rel(F.md)) console.log(DIM(`(prompt from ${P.__from[s.id]})`));
    console.log(P[s.id]);
  } else if (!existsSync(F.md)) console.log(YEL(missingPack(p)));
  else console.log(YEL(`No prompt for ${s.id} in ${rel(F.md)}. Copy it from ${p.config.boardUrl}`));
}

function cmdSet(p, argv) {
  const force = argv.includes('--force');
  const args = argv.filter((a) => a !== '--force');
  const [id, to, ...noteParts] = args;
  const note = noteParts.join(' ').trim();
  if (!id || !to) die('Usage: node scripts/plan.mjs set <ID> <todo|doing|done|blocked> "note"');
  const s = getStep(p, id);
  if (!STATUSES.includes(to)) die(`Status must be one of: ${STATUSES.join(', ')}`);
  const c = ctx(p);
  const from = s.status;
  if (from === to && !note) { console.log(`${s.id} is already ${to}.`); return; }
  const open = s.deps.filter((d) => c.st(d) !== 'done');
  if ((to === 'doing' || to === 'done') && open.length && !force)
    die(`${s.id} is not ready: ${open.map((d) => `${d} (${c.st(d)})`).join(', ')} not done yet. Pick a ready step: node scripts/plan.mjs`);
  if (to === 'blocked' && !note) die(`Say why: node scripts/plan.mjs set ${s.id} blocked "waiting for ..."`);
  if (to === 'done' && s.gate && !note) die(`${s.id} is a gate. Add the readiness result as the note, e.g. set ${s.id} done "all 5 checks pass"`);

  const today = c.today;
  if (to === 'doing') {
    const others = p.steps.filter((x) => x.status === 'doing' && x.id !== s.id);
    if (others.length) console.log(YEL(`! Also in progress: ${others.map((x) => x.id).join(', ')}. Solo rule: finish one step before the next.`));
    if (!s.startedAt) s.startedAt = today;
    s.doneAt = null;
  }
  if (to === 'done') {
    if (from !== 'doing') console.log(YEL(`! ${s.id} went to done without being "doing" first.`));
    if (!s.startedAt) s.startedAt = today;
    s.doneAt = today;
  }
  if (to === 'blocked') s.doneAt = null;
  if (to === 'todo') { s.startedAt = null; s.doneAt = null; }
  if (!p.config.startDate && (to === 'doing' || to === 'done')) {
    p.config.startDate = today;
    console.log(GRN(`Project start date set to ${dmy(today)}.`));
  }
  s.status = to;
  p.history.push({ at: nowIso(), id: s.id, from, to, note });
  save(p);
  console.log(GRN('✓ ') + `${s.id} ${from} → ${B(to)}` + (note ? DIM(` · ${note}`) : ''));
  if (to === 'done') afterDone(p, s);
}

function afterDone(p, s) {
  const c = ctx(p);
  const ph = p.phases.find((x) => x.n === s.phase);
  const nowReady = p.steps.filter((x) => x.deps.includes(s.id) && c.isReady(x));
  if (nowReady.length) console.log(`Now ready: ${nowReady.map((x) => `${x.id} ${x.title}${laterTag(p, x)}`).join(' · ')}`);
  if (s.repo === 'API') {
    const web = p.steps.find((x) => x.repo === 'WEB' && x.deps.includes(s.id));
    if (web) console.log(DIM(`Before ${web.id}: run the handoff prompt (node scripts/plan.mjs prompt handoff).`));
  }
  const phaseDone = p.steps.filter((x) => x.phase === s.phase).every((x) => x.status === 'done');
  if (phaseDone) {
    console.log(GRN(B(`\nPhase ${ph.n} · ${ph.name} is complete.`)));
    console.log(`1. Do the "Phase ${ph.n}" exit demo in ${rel(F.checks)} yourself and write the result in PROGRESS.md.`);
    console.log(`2. Tag it:  git -C hms-api tag ${ph.tag} && git -C hms-web tag ${ph.tag} && git -C hms-api push --tags && git -C hms-web push --tags`);
    console.log('3. Show it to the client (15 min) and sync the tracker page: node scripts/plan.mjs board');
  } else if (s.gate) {
    console.log(`Gate passed. Tag ${ph.tag} in both repos (git -C hms-api tag ${ph.tag} && git -C hms-web tag ${ph.tag}).`);
  }
}

function cmdList(p, arg) {
  const c = ctx(p);
  const only = arg !== undefined ? Number(arg) : null;
  if (only !== null && !p.phases.some((x) => x.n === only)) die('Phase must be 0 to 8.');
  console.log(DIM(`${pad('ID', 5)}${pad('status', 9)}${pad('est', 6)}${pad(c.cfg.startDate ? 'planned' : 'plan wk', 12)}title`));
  for (const ph of p.phases) {
    if (only !== null && ph.n !== only) continue;
    console.log(B(`Phase ${ph.n} · ${ph.name}`) + DIM(`  ${ph.modules} · exit tag ${ph.tag}`));
    for (const s of p.steps.filter((x) => x.phase === ph.n)) {
      const when = c.cfg.startDate ? dmy(c.at(c.win[s.id].from)) : `wk ${Math.floor(c.win[s.id].from) + 1}`;
      console.log(`${pad(s.id, 5)}${statusWord(s, c, 9)}${pad(s.est + 'w', 6)}${pad(when, 12)}${s.title}`);
    }
  }
}

function cmdWeek(p) {
  const c = ctx(p);
  const since = addDays(c.today, -6);
  console.log(B(`Weekly review · ${dmy(since)} → ${dmy(c.today)}`));
  console.log();
  const moves = p.history.filter((h) => dateIn(h.at, c.tz) >= since);
  const doneIds = [...new Set(moves.filter((h) => h.to === 'done').map((h) => h.id))];
  console.log(`${B('Finished this week:')} ${doneIds.length ? doneIds.map((id) => `${id} ${c.byId[id].title}`).join(' · ') : 'nothing'}`);
  const started = [...new Set(moves.filter((h) => h.to === 'doing').map((h) => h.id))].filter((id) => !doneIds.includes(id));
  if (started.length) console.log(`${B('Started:')} ${started.join(', ')}`);
  scheduleLines(c).forEach((l) => console.log(l));
  const doing = p.steps.filter((s) => s.status === 'doing');
  doing.forEach((s) => console.log(`${BLU('Doing')} ${s.id} ${s.title}  ${ageFlag(s, c)}`));
  p.steps.filter((s) => s.status === 'blocked').forEach((s) => console.log(`${RED('Blocked')} ${s.id} ${s.title} ${DIM(lastNote(p, s.id))}`));

  const oq = openQuestions(progressText());
  if (oq === null) console.log(YEL('PROGRESS.md not found.'));
  else console.log(`${B('Open questions:')} ${oq.length}${oq.length > 5 ? RED(' · more than 5: chase the client this week') : ''}`);
  oq?.slice(0, 5).forEach((r) => console.log(DIM(`  - ${r.slice(1, -1).join(' · ') || r.join(' · ')}`)));

  const due = reminderList(p, c).filter((r) => r.isDue);
  if (due.length) { console.log(YEL(`Reminders due (${due.length}):`)); due.forEach((r) => console.log(`  ${r.id}${r.late ? RED(' (late)') : ''} ${r.text}`)); }

  // next week: fill one calendar week of capacity in plan order
  const cap = 7 / c.weekDays;
  let used = 0;
  const plan = [];
  for (const s of p.steps) {
    if (s.status === 'done') continue;
    plan.push(s);
    used += s.status === 'doing' ? s.est / 2 : s.est;
    if (used >= cap) break;
  }
  const spill = used > cap + 0.05;
  console.log(`${B('Next week:')} ${plan.map((s, i) => s.id + (spill && i === plan.length - 1 ? ' (starts)' : '')).join(' → ')}` +
    DIM(`  (your week holds ≈ ${wk(cap)} plan-weeks of work)`));

  const checks = checklistSection('Every week');
  if (checks.length) { console.log(); console.log(B('Weekly checks')); checks.forEach((l) => console.log('  ' + l)); }
  console.log();
  console.log(DIM('Sync the tracker page: ') + boardLine(p));
}

const boardLine = (p) => { const x = p.steps.filter((s) => s.status !== 'todo').map((s) => `${s.id}=${s.status}`); return x.length ? x.join(' ') : '(all todo)'; };
function cmdBoard(p) {
  console.log(boardLine(p));
  console.log(DIM(`Paste this line into the Claude chat of the HMS project with "update the board", or tick the steps by hand: ${p.config.boardUrl}`));
}

function cmdRemind(p, args) {
  const c = ctx(p);
  if (args[0] === 'done' || args[0] === 'undo') {
    const r = (p.reminders || []).find((x) => x.id.toLowerCase() === String(args[1] || '').toLowerCase());
    if (!r) die(`Unknown reminder "${args[1] || ''}". List them: node scripts/plan.mjs remind`);
    r.done = args[0] === 'done';
    r.doneAt = r.done ? c.today : null;
    save(p);
    console.log(GRN('✓ ') + `${r.id} ${r.done ? 'done' : 'open again'}`);
    return;
  }
  for (const r of reminderList(p, c)) {
    const when = r.done ? GRN('done      ') : r.isDue ? YEL('DUE       ') : DIM(pad(r.due ? dmy(r.due) : `plan wk ${Math.floor(r.planWeek) + 1}`, 10));
    console.log(`${B(r.id)} ${when} ${DIM(`before ${pad(r.before, 3)}`)} ${r.text}`);
  }
}

function cmdPrompt(p, name) {
  const keys = {
    resume: 'resume', close: 'close', 'close-out': 'close', handoff: 'handoff',
    'claude-root': 'claude-root', root: 'claude-root', 'claude-api': 'claude-api', api: 'claude-api',
    'claude-web': 'claude-web', web: 'claude-web', progress: 'progress',
  };
  const k = keys[name];
  if (!k) die('Usage: node scripts/plan.mjs prompt <resume|close|handoff|claude-root|claude-api|claude-web|progress>');
  const P = prompts();
  if (P && P[k]) return console.log(P[k]);
  if (p.sessionPrompts?.[k]) return console.log(p.sessionPrompts[k]);
  die(existsSync(F.md) ? `"${name}" not found in ${rel(F.md)}.` : missingPack(p));
}

function cmdConfig(p, args) {
  const [k, v] = args;
  if (!k) {
    const c = ctx(p);
    console.log(`startDate    ${p.config.startDate ? dmy(p.config.startDate) : '(not started)'}`);
    console.log(`hoursPerWeek ${p.config.hoursPerWeek}  (full-time = ${p.config.fullTimeHours}; 1 plan-week = ${wk(c.weekDays)} calendar days)`);
    console.log(`timeZone     ${p.config.timeZone}`);
    return;
  }
  if (k === 'hours') {
    const n = Number(v);
    if (!(n >= 4 && n <= 80)) die('Hours per week must be between 4 and 80.');
    p.config.hoursPerWeek = n;
  } else if (k === 'start') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '') || isNaN(toMs(v))) die('Use a date like 2026-12-07.');
    p.config.startDate = v;
  } else die('Usage: node scripts/plan.mjs config [hours <n> | start YYYY-MM-DD]');
  save(p);
  console.log(GRN('✓ ') + `${k} = ${v}`);
  scheduleLines(ctx(p)).forEach((l) => console.log(l));
}

function cmdCheck(p) {
  const E = [], W = [];
  const idx = {};
  p.steps.forEach((s, i) => { if (s.id in idx) E.push(`duplicate step id ${s.id}`); idx[s.id] = i; });
  const stOf = (id) => p.steps[idx[id]]?.status;
  for (const s of p.steps) {
    if (!STATUSES.includes(s.status)) E.push(`${s.id}: unknown status "${s.status}"`);
    if (!(s.est > 0)) E.push(`${s.id}: estimate must be more than 0`);
    if (!p.phases.some((x) => x.n === s.phase)) E.push(`${s.id}: unknown phase ${s.phase}`);
    for (const d of s.deps) {
      if (!(d in idx)) E.push(`${s.id}: unknown dependency ${d}`);
      else if (idx[d] > idx[s.id]) E.push(`${s.id}: depends on ${d}, which comes later in the plan order`);
    }
    const open = s.deps.filter((d) => stOf(d) !== 'done');
    if (s.status === 'done' && open.length) E.push(`${s.id} is done but ${open.join(', ')} not done`);
    if (s.status === 'doing' && open.length) W.push(`${s.id} is doing but ${open.join(', ')} not done`);
    if (s.status === 'done' && !s.doneAt) W.push(`${s.id} is done but has no doneAt date`);
  }
  const doing = p.steps.filter((s) => s.status === 'doing');
  if (doing.length > 1) W.push(`${doing.length} steps in progress (${doing.map((s) => s.id).join(', ')}). Solo rule: one at a time.`);
  if (p.steps.some((s) => s.status !== 'todo') && !p.config.startDate) W.push('startDate is missing: node scripts/plan.mjs config start YYYY-MM-DD');

  const P = prompts();
  if (!existsSync(F.md)) W.push(`${rel(F.md)} missing: save the Project doc claude/hms-solo-build-prompts.md there.`);
  else {
    const miss = p.steps.filter((s) => !P[s.id]).map((s) => s.id);
    if (miss.length) W.push(`${rel(F.md)} has no prompt for: ${miss.join(', ')}`);
    for (const k of ['resume', 'close', 'handoff', 'claude-root', 'claude-api', 'claude-web']) if (!P[k]) W.push(`${rel(F.md)} has no "${k}" prompt`);
  }

  const t = progressText();
  if (t == null) W.push('PROGRESS.md missing in the workspace root');
  else if (doing.length) {
    const cur = currentStepLine(t);
    if (cur !== null && !doing.some((s) => new RegExp(`\\b${s.id}\\b`).test(cur)))
      W.push(`PROGRESS.md "Current step: ${cur}" does not match the plan (doing: ${doing.map((s) => s.id).join(', ')})`);
  }

  const curPh = p.phases.find((ph) => p.steps.some((s) => s.phase === ph.n && s.status !== 'done'));
  if (curPh) {
    const need = new Map();
    p.steps.filter((s) => s.module && s.status !== 'done' && (s.phase === curPh.n || s.phase === curPh.n + 1))
      .forEach((s) => { if (!need.has(s.module)) need.set(s.module, s.id); });
    for (const [m, first] of [...need].sort()) {
      const f = join(F.specs, `${m}.md`);
      if (!existsSync(f) || /PASTE-SPEC/.test(readFileSync(f, 'utf8'))) W.push(`docs/specs/${m}.md has no spec text yet (first needed by ${first})`);
    }
  }
  const c = ctx(p);
  const due = reminderList(p, c).filter((r) => r.isDue);
  if (due.length) W.push(`${due.length} reminder${due.length > 1 ? 's' : ''} due: ${due.map((r) => r.id).join(', ')} (node scripts/plan.mjs remind)`);

  E.forEach((e) => console.log(RED('ERROR ') + e));
  W.forEach((w) => console.log(YEL('warn  ') + w));
  if (!E.length) console.log(GRN('✓ plan is consistent') + (W.length ? DIM(` (${W.length} warning${W.length > 1 ? 's' : ''})`) : ''));
  process.exitCode = E.length ? 1 : 0;
}

function help() {
  console.log(`${B('HMS build tracker')}  (run from the workspace root)

  node scripts/plan.mjs                 where you are: progress, ahead/behind, forecast, ready steps, reminders
  node scripts/plan.mjs show <ID>       a step's details and its prompt
  node scripts/plan.mjs set <ID> <todo|doing|done|blocked> "note"
                                        change status (refuses doing/done while dependencies are open)
  node scripts/plan.mjs list [phase]    all steps (or one phase) with estimates and planned dates
  node scripts/plan.mjs week            weekly review: finished, schedule, open questions, next week, checks
  node scripts/plan.mjs check           consistency check (exit code 1 on errors; runs in CI)
  node scripts/plan.mjs board           one line to sync the tracker page
  node scripts/plan.mjs remind [done|undo <R-ID>]   lead-time reminders (ABDM, DLT, CA, hardware...)
  node scripts/plan.mjs prompt <resume|close|handoff|claude-root|claude-api|claude-web|progress>
  node scripts/plan.mjs config [hours <n> | start YYYY-MM-DD]

Estimates are in full-time weeks (40 h). "config hours" stretches the calendar to your real pace.`);
}

/* ---------- main ---------- */
const [cmd = 'status', ...rest] = process.argv.slice(2);
if (['help', '-h', '--help'].includes(cmd)) { help(); process.exit(0); }
const plan = load();
switch (cmd) {
  case 'status': cmdStatus(plan); break;
  case 'show': cmdShow(plan, rest[0]); break;
  case 'set': cmdSet(plan, rest); break;
  case 'list': cmdList(plan, rest[0]); break;
  case 'week': cmdWeek(plan); break;
  case 'check': cmdCheck(plan); break;
  case 'board': cmdBoard(plan); break;
  case 'remind': cmdRemind(plan, rest); break;
  case 'prompt': cmdPrompt(plan, rest[0]); break;
  case 'config': cmdConfig(plan, rest); break;
  default: die(`Unknown command "${cmd}". See: node scripts/plan.mjs help`);
}
