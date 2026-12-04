#!/usr/bin/env node
// Lists missing or doubtful data race by race, so it can be filled from the original
// screenshots. Nothing is guessed or changed.  node tools/data-gaps.mjs [--season 12] > reports/data-gaps.md
import { loadSite, normTeam, classified } from './lib.mjs';

const arg = k => (process.argv.includes(k) ? Number(process.argv[process.argv.indexOf(k) + 1]) : null);
const only = arg('--season');
const { DB } = loadSite();
const out = ['# Data gaps', '', `Generated ${new Date().toISOString().slice(0, 10)} by tools/data-gaps.mjs. Fill these from the original qualifying and race screenshots; never estimate.`, ''];
const KNOWN_TEAMS = new Set(['Mercedes', 'Cadillac', 'Racing Bulls', 'Alpine', 'Red Bull', 'Williams', 'Ferrari', 'Aston Martin', 'Audi', 'McLaren', 'Haas', 'Kick Sauber']);
let total = 0;
for (const race of DB.races.filter(r => !only || r.season === only).sort((a, b) => a.season - b.season || a.round - b.round)) {
  const rows = DB.results.filter(r => r.season === race.season && r.round === race.round);
  const items = [];
  const list = (test, what) => { const names = rows.filter(test).map(r => r.driver); if (names.length) items.push(`${what}: ${names.length === rows.length ? 'all drivers' : names.join(', ')}`); };
  list(r => r.qual == null && r.status !== 'DNS', 'Qualifying position missing');
  list(r => r.qlap == null && r.status !== 'DNS', 'Qualifying lap time missing');
  list(r => r.grid == null || r.grid === 0 && r.status !== 'DNS', 'Grid position missing');
  list(r => r.bestlap == null && r.status !== 'DNS', 'Best race lap missing');
  list(r => !r.laps && classified(r), 'Completed laps missing (recorded as 0 or blank)');
  list(r => !KNOWN_TEAMS.has(normTeam(r.team)), 'Team not a current constructor name');
  if (race.round >= 1 && race.dotd == null) items.push(race.provisional ? 'Community Driver of the Day not confirmed yet' : 'Community Driver of the Day not recorded');
  if (race.round >= 1 && race.season >= 12 && race.provisional === undefined) items.push('No provisional/final status');
  if (items.length) { total += items.length; out.push(`## Season ${race.season} Round ${race.round} — ${race.event}${race.provisional ? ' (provisional)' : ''}`, '', ...items.map(i => '- ' + i), ''); }
}
const adj = (DB.championshipAdjustments || []).filter(a => !only || a.season === only);
if (adj.length) { out.push('## Unexplained standings adjustments', '', ...adj.map(a => `- ${a.driver} ${a.points > 0 ? '+' : ''}${a.points} (Season ${a.season}): ${a.notes}`), ''); total += adj.length; }
out.push(`${total} gaps listed.`);
console.log(out.join('\n'));
