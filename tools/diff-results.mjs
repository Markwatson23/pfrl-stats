#!/usr/bin/env node
// Lists every result and standings figure that changed between two versions of the data.
// Use it when a provisional round becomes final:  node tools/diff-results.mjs --from <git-ref> [--season 12]
// The output is the correction list for already-published articles and graphics.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { ROOT, loadSite, standings, latestRound, resultLabel, loadRegister, displayName } from './lib.mjs';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const from = arg('--from', 'HEAD~1');
const season = Number(arg('--season', 12));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfrl-old-'));
const show = f => execSync(`git show ${from}:${f}`, { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
fs.writeFileSync(path.join(dir, 'index.html'), show('index.html'));
fs.mkdirSync(path.join(dir, 'data'));
try { fs.writeFileSync(path.join(dir, 'data', 'pfrl-db.js'), show('data/pfrl-db.js')); } catch { /* older versions keep the data inside index.html */ }
const A = loadSite(path.join(dir, 'index.html')).DB, B = loadSite().DB;
const N = n => displayName(loadRegister(), n);
const key = r => `${r.season}-${r.round}-${r.driver}`;
const lines = [];
const ma = new Map(A.results.filter(r => r.season === season).map(r => [key(r), r]));
const mb = new Map(B.results.filter(r => r.season === season).map(r => [key(r), r]));
for (const [k, b] of mb) {
  const a = ma.get(k);
  if (!a) { lines.push(`ADDED   R${b.round} ${b.event}: ${N(b.driver)} ${resultLabel(b)} ${b.points} pts`); continue; }
  const ch = ['position', 'status', 'points', 'team', 'grid', 'qual'].filter(f => JSON.stringify(a[f]) !== JSON.stringify(b[f]));
  if (ch.length) lines.push(`CHANGED R${b.round} ${b.event}: ${N(b.driver)} ` + ch.map(f => `${f} ${a[f]} → ${b[f]}`).join(', '));
}
for (const [k, a] of ma) if (!mb.has(k)) lines.push(`REMOVED R${a.round} ${a.event}: ${N(a.driver)}`);
for (const rb of B.races.filter(r => r.season === season)) {
  const ra = A.races.find(r => r.season === season && r.round === rb.round);
  if (!ra) continue;
  for (const f of ['winner', 'pole', 'dotd', 'gameDotd', 'fastestLapDriver', 'mostOvertakes', 'provisional', 'final'])
    if (JSON.stringify(ra[f]) !== JSON.stringify(rb[f])) lines.push(`RACE    R${rb.round} ${rb.event}: ${f} ${ra[f]} → ${rb[f]}`);
}
const through = Math.min(latestRound(A, season), latestRound(B, season));
const sa = standings(A, season, through), sb = standings(B, season, through);
for (const d of sb.drivers) { const o = sa.drivers.find(x => x.name === d.name); if (!o || o.points !== d.points || o.pos !== d.pos) lines.push(`DRIVERS after R${through}: ${N(d.name)} ${o ? `P${o.pos} ${o.points}` : 'new'} → P${d.pos} ${d.points}`); }
for (const t of sb.teams) { const o = sa.teams.find(x => x.name === t.name); if (!o || o.points !== t.points || o.pos !== t.pos) lines.push(`TEAMS after R${through}: ${t.name} ${o ? `P${o.pos} ${o.points}` : 'new'} → P${t.pos} ${t.points}`); }
console.log(lines.length ? lines.join('\n') + `\n\n${lines.length} changes since ${from}. Any article or graphic quoting the old figures needs a correction.` : `No result or standings changes since ${from}.`);
