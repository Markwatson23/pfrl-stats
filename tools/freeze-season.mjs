#!/usr/bin/env node
// Locks a finished season: writes data/seasons/S<n>.json with its final standings and a
// fingerprint of every result row. tools/validate.mjs then fails if any later edit changes
// a frozen season. Run once when a season is complete:  node tools/freeze-season.mjs --season 12
// To correct a frozen season deliberately, delete its file, fix the data, and freeze again.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, loadSite, standings, latestRound } from './lib.mjs';

export function fingerprint(DB, season) {
  const rows = DB.results.filter(r => r.season === season)
    .map(r => [r.round, r.driver, r.team, r.position, r.status, r.points])
    .sort((a, b) => a[0] - b[0] || String(a[1]).localeCompare(String(b[1])));
  const adj = (DB.championshipAdjustments || []).filter(a => a.season === season).map(a => [a.round, a.driver, a.points]);
  return crypto.createHash('sha256').update(JSON.stringify({ rows, adj })).digest('hex').slice(0, 16);
}
export function snapshot(DB, season) {
  const last = latestRound(DB, season);
  const st = standings(DB, season, last);
  return {
    season, rounds: last, frozenOn: new Date().toISOString().slice(0, 10), fingerprint: fingerprint(DB, season),
    drivers: st.drivers.map(d => ({ pos: d.pos, driver: d.name, points: d.points, wins: d.wins })),
    constructors: st.teams.map(t => ({ pos: t.pos, team: t.name, points: t.points, wins: t.wins })),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const season = Number(process.argv[process.argv.indexOf('--season') + 1]);
  if (!season) { console.error('Usage: node tools/freeze-season.mjs --season <n>'); process.exit(2); }
  const { DB } = loadSite();
  const race = DB.races.filter(r => r.season === season && r.round >= 1);
  if (race.some(r => r.provisional)) { console.error(`Season ${season} still has provisional rounds; confirm them first.`); process.exit(1); }
  const file = path.join(ROOT, 'data', 'seasons', `S${season}.json`);
  if (fs.existsSync(file) && !process.argv.includes('--force')) { console.error(`${path.relative(ROOT, file)} already exists. Delete it (or pass --force) to re-freeze.`); process.exit(1); }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const snap = snapshot(DB, season);
  fs.writeFileSync(file, JSON.stringify(snap, null, 2) + '\n');
  console.log(`Froze Season ${season}: ${snap.rounds} rounds, champion ${snap.drivers[0].driver} (${snap.drivers[0].points}), constructors ${snap.constructors[0].team} (${snap.constructors[0].points}).`);
}
