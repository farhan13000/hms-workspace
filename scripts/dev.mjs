#!/usr/bin/env node
// pnpm dev (workspace root): starts hms-api (port 4000) and hms-web (port 5173) together.
//
// Why not `concurrently`: it always gives each child an open stdin pipe, and on Windows `tsx watch`
// (hms-api's dev command) waits on that pipe and never starts the server. Here stdin is closed
// ('ignore'), output lines get coloured [api] / [web] prefixes, and Ctrl+C stops both apps.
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

const apps = [
  { name: 'api', dir: 'hms-api', colour: 34 }, // blue
  { name: 'web', dir: 'hms-web', colour: 32 }, // green
];

const missing = apps.filter((a) => !existsSync(join(ROOT, a.dir, 'package.json')));
if (missing.length) {
  console.error(`Missing: ${missing.map((a) => a.dir).join(', ')} (clone the repo and run pnpm install in it).`);
  process.exit(1);
}

let stopping = false;
const children = apps.map((app) => {
  const child = spawn('pnpm', ['-C', app.dir, 'dev'], {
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
  child.on('exit', (code, signal) => {
    console.log(`${prefix} exited (${signal ?? `code ${code}`})`);
    if (!stopping) stopAll(code ?? 1); // one app died: stop the other too
  });
  return child;
});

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

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
console.log(paint(90, 'Starting hms-api on http://localhost:4000 and hms-web on http://localhost:5173 (Ctrl+C stops both)'));
