#!/usr/bin/env node
// Race-week validator. Run: node tools/validate.mjs [--season 12]
// Exits 1 if any ERROR is found, so it can block a merge in GitHub Actions.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadSite, loadRegister, scaleFor, classified, normTeam, standings, seasonRaces, latestRound } from './lib.mjs';
import { snapshot } from './freeze-season.mjs';

const season = Number(process.argv[process.argv.indexOf('--season') + 1]) || 12;
const { src, DB, raceArticles, upcomingRaces } = loadSite();
const register = loadRegister();
const issues = [];
const add = (level, where, msg) => issues.push({ level, where, msg });

// 1. Every driver is in the register.
for (const name of new Set(DB.results.map(r => r.driver))) {
  if (!register.drivers[name]) {
    const owner = Object.entries(register.drivers).find(([, d]) => d.aliases.includes(name));
    add('ERROR', 'drivers', owner ? `"${name}" is an alias of "${owner[0]}". Enter results under "${owner[0]}".` : `"${name}" is not in data/drivers.js. Add them once, with any aliases.`);
  }
}
for (const name of [...new Set(DB.races.flatMap(r => [r.winner, r.pole, r.dotd, r.gameDotd, r.fastestLapDriver, r.mostOvertakes]).filter(Boolean))]) {
  if (!register.drivers[name]) add('ERROR', 'races', `Award or result name "${name}" is not a registered driver.`);
}

// 1b. Permanent IDs (Season 13 plan): every driver and team has a unique, never-changing ID.
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
for (const [kind, group] of [['driver', register.drivers], ['team', register.teams || {}]]) {
  const seen = new Map();
  for (const [key, entry] of Object.entries(group)) {
    if (!entry.id) { add('ERROR', kind + 's', `${kind} "${key}" has no permanent id.`); continue; }
    if (!ID_RE.test(entry.id)) add('ERROR', kind + 's', `${kind} "${key}" id "${entry.id}" must be lowercase letters, digits and hyphens.`);
    if (seen.has(entry.id)) add('ERROR', kind + 's', `${kind} id "${entry.id}" is used by both "${seen.get(entry.id)}" and "${key}".`);
    seen.set(entry.id, key);
  }
}

// 2. Per-race checks.
for (const race of DB.races) {
  const id = `S${race.season} R${race.round} ${race.event}`;
  const rows = DB.results.filter(r => r.season === race.season && r.round === race.round);
  if (!rows.length) { add('ERROR', id, 'Race has no result rows.'); continue; }
  const seen = new Set();
  for (const r of rows) {
    if (seen.has(r.driver)) add('ERROR', id, `${r.driver} appears twice.`);
    seen.add(r.driver);
    if (r.event !== race.event) add('ERROR', id, `${r.driver} row says event "${r.event}".`);
    if (race.round === 0) { if (r.points) add('ERROR', id, `${r.driver} has points in a Round 0 (non-points) race.`); continue; }
    const expected = classified(r) ? scaleFor(r.position) : 0;
    if ((Number(r.points) || 0) !== expected) {
      const confirmed = /confirmed by league administrator/i.test(r.notes || '') || r.pointsOverrideReason;
      add(confirmed ? 'NOTE' : 'ERROR', id, `${r.driver} ${classified(r) ? 'P' + r.position : r.status} has ${r.points} pts; the scale gives ${expected}.${confirmed ? ' Override is documented.' : ''}`);
    }
    if (!['Finished', 'DNF', 'DSQ', 'DNS'].includes(r.status)) add('ERROR', id, `${r.driver} has unknown status "${r.status}".`);
    if (normTeam(r.team) === 'Unknown') add('WARN', id, `${r.driver} has no team.`);
  }
  if (race.round === 0) continue;
  const positions = rows.filter(classified).map(r => r.position).sort((a, b) => a - b);
  positions.forEach((p, i) => { if (p !== i + 1) add('ERROR', id, `Classified positions are not 1..${positions.length} (found ${positions.join(',')}).`); });
  const count = s => rows.filter(r => r.status === s).length;
  if (race.entries !== rows.length) add('ERROR', id, `entries ${race.entries} but ${rows.length} result rows.`);
  if (race.finished !== count('Finished')) add('ERROR', id, `finished ${race.finished} but ${count('Finished')} rows.`);
  if (race.dnf !== count('DNF')) add('ERROR', id, `dnf ${race.dnf} but ${count('DNF')} rows.`);
  if ((race.dsq || 0) !== count('DSQ')) add('ERROR', id, `dsq ${race.dsq} but ${count('DSQ')} rows.`);
  const winner = rows.find(r => classified(r) && r.position === 1);
  if (winner && winner.driver !== race.winner) add('ERROR', id, `winner is ${race.winner} but P1 row is ${winner.driver}.`);
  const q1 = rows.find(r => r.qual === 1);
  if (q1 && q1.driver !== race.pole) add('ERROR', id, `pole is ${race.pole} but qualifying P1 row is ${q1.driver}.`);
  if (race.season === season && race.round >= 8 && race.provisional === undefined) add('WARN', id, 'No provisional/final flag.');
  if (race.provisional && race.final) add('ERROR', id, 'Marked both provisional and final.');
  const rowProvisional = rows.filter(r => r.pointsProvisional === true).length;
  if (race.final && rowProvisional) add('ERROR', id, `${rowProvisional} rows still have pointsProvisional: true.`);
  if (race.gameDotd && race.dotd === undefined) add('WARN', id, 'Game DOTD stored but community DOTD field missing.');
}

// 3. Circuit names: one name per circuitId, and no circuit stored under two names.
const byCircuit = new Map();
for (const r of DB.races) if (r.circuitId) (byCircuit.get(r.circuitId) || byCircuit.set(r.circuitId, new Set()).get(r.circuitId)).add(r.event);
for (const [cid, names] of byCircuit) if (names.size > 1) add('ERROR', 'circuits', `${cid} is stored as ${[...names].join(' and ')}.`);
const KNOWN_SPLITS = [['Australia', 'Melbourne'], ['Spa', 'Spa-Francorchamps'], ['Abu Dhabi', 'Yas Marina'], ['Austin', 'COTA'], ['Brazil', 'Interlagos'], ['Monza', 'Italy'], ['Silverstone', 'Britain']];
const events = new Set(DB.races.map(r => r.event));
for (const pair of KNOWN_SPLITS) if (pair.every(e => events.has(e))) add('ERROR', 'circuits', `Both "${pair[0]}" and "${pair[1]}" exist. Merge them under one name.`);

// 4. Adjustments must be explained.
for (const a of DB.championshipAdjustments || []) add('WARN', 'adjustments', `${a.driver} ${a.points > 0 ? '+' : ''}${a.points} (S${a.season} R${a.round}) — ${a.notes}`);

// 5. Reconcile against the transcribed official standings.
const off = DB.officialStandings;
if (off && off.season === season) {
  const st = standings(DB, season, off.throughRound);
  for (const o of off.drivers) {
    const c = st.drivers.find(d => d.name === o.driver);
    if (!c) add('ERROR', 'official', `${o.driver} is in the official standings but has no results.`);
    else if (c.points !== o.points) add('ERROR', 'official', `${o.driver}: official ${o.points}, recalculated ${c.points} (through R${off.throughRound}).`);
  }
  for (const o of off.teams || []) {
    const c = st.teams.find(t => t.name === o.team);
    if (c && c.points !== o.points) add('ERROR', 'official', `${o.team}: official ${o.points}, recalculated ${c.points}.`);
  }
}

// 6. Site housekeeping: next race scheduled, articles linked, no stale hard-coded labels.
const last = latestRound(DB, season);
const now = Date.now();
const next = upcomingRaces.filter(u => u.season === season && u.round > last).sort((a, b) => a.round - b.round)[0];
const lastRace = seasonRaces(DB, season).find(r => r.round === last);
if (!next && !(lastRace && lastRace.final && lastRace.round >= 12)) add('ERROR', 'schedule', `No upcomingRaces entry after Round ${last}.`);
if (next && Date.parse(next.start) < now) add('WARN', 'schedule', `Round ${next.round} start ${next.start} is in the past but has no results.`);
if (!raceArticles[`${season}-${last}`]?.review) add('WARN', 'articles', `No review link for Round ${last}.`);
if (next && !raceArticles[`${season}-${next.round}`]?.preview) add('NOTE', 'articles', `No preview link yet for Round ${next.round} (${next.event}).`);
for (const [re, why] of [[/Final standings through/i, 'hard-coded "Final standings through" label'], [/Suzuka Race Hub/i, 'hard-coded Suzuka Race Hub tile']]) if (re.test(src)) add('WARN', 'site', `Found ${why}.`);

// 7. Frozen seasons must not change.
const seasonsDir = path.join(ROOT, 'data', 'seasons');
if (fs.existsSync(seasonsDir)) for (const f of fs.readdirSync(seasonsDir).filter(f => /^S\d+\.json$/.test(f))) {
  const frozen = JSON.parse(fs.readFileSync(path.join(seasonsDir, f), 'utf8'));
  const now = snapshot(DB, frozen.season);
  if (now.fingerprint !== frozen.fingerprint) add('ERROR', `frozen S${frozen.season}`, `Season ${frozen.season} results changed after it was frozen on ${frozen.frozenOn}.`);
  for (const d of frozen.drivers) { const c = now.drivers.find(x => x.driver === d.driver); if (!c || c.points !== d.points || c.pos !== d.pos) add('ERROR', `frozen S${frozen.season}`, `${d.driver}: frozen P${d.pos} ${d.points}, now ${c ? 'P' + c.pos + ' ' + c.points : 'missing'}.`); }
  for (const t of frozen.constructors) { const c = now.constructors.find(x => x.team === t.team); if (!c || c.points !== t.points) add('ERROR', `frozen S${frozen.season}`, `${t.team}: frozen ${t.points}, now ${c ? c.points : 'missing'}.`); }
}

// Report
const order = { ERROR: 0, WARN: 1, NOTE: 2 };
issues.sort((a, b) => order[a.level] - order[b.level]);
const counts = Object.fromEntries(Object.keys(order).map(k => [k, issues.filter(i => i.level === k).length]));
if (process.argv.includes('--json')) console.log(JSON.stringify({ counts, issues }, null, 2));
else {
  for (const i of issues) console.log(`${i.level.padEnd(5)} ${i.where.padEnd(26)} ${i.msg}`);
  console.log(`\n${counts.ERROR} errors, ${counts.WARN} warnings, ${counts.NOTE} notes.`);
}
process.exit(counts.ERROR ? 1 : 0);
