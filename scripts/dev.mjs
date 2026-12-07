#!/usr/bin/env node
// pnpm dev (workspace root): starts hms-api (port 4000) and hms-web (port 5173) together.
//
// Why not `concurrently`: it always gives each child an open stdin pipe, and on Windows `tsx watch`
// (hms-api's dev command) waits on that pipe and never starts the server. Here stdin is closed
// ('ignore'), output lines get coloured [api] / [web] prefixes, and Ctrl+C stops both apps.
//
// Fresh clone: hms-web's typed API client (src/api/generated) is not committed and is made from the running
// API's openapi.json. If it is missing, this script starts the API first, waits until /health answers, runs
// pnpm -C hms-web api:gen, and only then starts the web app. Later runs start both at once.
// Plain Node, no dependencies.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const HEALTH_URL = 'http://localhost:4000/api/v1/health';
const GENERATED = join(ROOT, 'hms-web', 'src', 'api', 'generated');

const api = { name: 'api', dir: 'hms-api', colour: 34, args: ['dev'] }; // blue
const web = { name: 'web', dir: 'hms-web', colour: 32, args: ['dev'] }; // green

const missing = [api, web].filter((a) => !existsSync(join(ROOT, a.dir, 'package.json')));
if (missing.length) {
  console.error(`Missing: ${missing.map((a) => a.dir).join(', ')} (clone the repo and run pnpm install in it).`);
  process.exit(1);
}

let stopping = false;
const children = [];

/** Runs `pnpm -C <dir> <args>` with prefixed output. `longRunning`: if it exits, stop everything. */
function run(app, { longRunning = true } = {}) {
  const child = spawn('pnpm', ['-C', app.dir, ...app.args], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWin, // pnpm is pnpm.cmd on Windows
    detached: !isWin, // own process group on macOS/Linux, so the whole tree can be stopped
    env: { ...process.env, ...(color ? { FORCE_COLOR: '1' } : {}) },
  });
  const prefix = paint(app.colour, `[${app.name}]`);
  for (const stream of [child.stdout, child.stderr]) {
    createInterface({ input: stream }).on('line', (line) => console.log(`${prefix} ${line}`));
  }
  children.push(child);
  const exited = new Promise((resolve) => {
    child.on('exit', (code, signal) => {
      if (longRunning) {
        console.log(`${prefix} exited (${signal ?? `code ${code}`})`);
        if (!stopping) stopAll(code ?? 1); // one app died: stop the other too
      }
      resolve(code ?? 1);
    });
  });
  return { child, exited };
}

function kill(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (isWin) spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      /* already gone */
    }
  }
}

function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  children.forEach(kill);
  setTimeout(() => process.exit(code), 1500).unref();
}

/** Waits until the API's health endpoint answers (any HTTP status means the server is up). */
async function waitForApi(timeoutMs = 120_000) {
  const until = Date.now() + timeoutMs;
  while (!stopping && Date.now() < until) {
    try {
      await fetch(HEALTH_URL);
      return true;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  return false;
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
console.log(paint(90, 'Starting hms-api on http://localhost:4000 and hms-web on http://localhost:5173 (Ctrl+C stops both)'));

run(api);
if (!existsSync(GENERATED)) {
  const note = paint(90, '[dev]');
  console.log(`${note} hms-web/src/api/generated is missing: waiting for the API, then running api:gen`);
  if (!(await waitForApi())) {
    console.error(`${note} the API did not answer on ${HEALTH_URL}; check hms-api/.env, then run pnpm dev again`);
    stopAll(1);
  } else {
    const code = await run({ ...web, name: 'gen', args: ['api:gen'] }, { longRunning: false }).exited;
    if (code !== 0) {
      console.error(`${note} api:gen failed (code ${code}); the web app would not compile without it`);
      stopAll(1);
    }
  }
}
if (!stopping) run(web);
