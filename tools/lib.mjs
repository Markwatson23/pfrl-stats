// Shared helpers for the PFRL race-week tools.
// Reads everything from index.html so the race data is entered in exactly one place.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const POINTS = [26, 21, 17, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
export const MAX_RACE = POINTS[0];
export const MAX_TEAM_RACE = POINTS[0] + POINTS[1];

export function scaleFor(position) {
  return Number.isInteger(position) && position >= 1 && position <= POINTS.length ? POINTS[position - 1] : 0;
}

// Pull a JS literal (object or array) that follows `marker` out of the page source.
function extractLiteral(src, marker) {
  const at = src.indexOf(marker);
  if (at < 0) return undefined;
  let i = src.indexOf('=', at) + 1;
  while (/\s/.test(src[i])) i++;
  const open = src[i], close = open === '{' ? '}' : ']';
  let depth = 0, inStr = null;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (inStr) { if (c === '\\') { j++; continue; } if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
    if (c === open) depth++;
    else if (c === close && --depth === 0) return vm.runInNewContext('(' + src.slice(i, j + 1) + ')');
  }
  throw new Error('Unterminated literal after ' + marker);
}

export function loadSite(file = process.env.PFRL_INDEX || path.join(ROOT, 'index.html'), dbFile) {
  const dir = path.dirname(file);
  let src = fs.readFileSync(file, 'utf8');
  // Site code lives in js/*.js; include it so article links and the calendar can be found.
  for (const f of ['data/articles.js', 'data/schedule.js']) if (fs.existsSync(path.join(dir, f))) src += '\n' + fs.readFileSync(path.join(dir, f), 'utf8');
  const jsDir = path.join(dir, 'js');
  if (fs.existsSync(jsDir)) for (const f of fs.readdirSync(jsDir).sort()) if (f.endsWith('.js')) src += '\n' + fs.readFileSync(path.join(jsDir, f), 'utf8');
  let DB = extractLiteral(src, 'const DB=');
  let dbSrc = null;
  if (!DB) {
    // Race data lives in data/pfrl-db.js, loaded by index.html before the main script.
    dbSrc = fs.readFileSync(dbFile || process.env.PFRL_DB || path.join(dir, 'data', 'pfrl-db.js'), 'utf8');
    DB = extractLiteral(dbSrc, 'const DB =') || extractLiteral(dbSrc, 'const DB=');
  }
  if (!DB) throw new Error('Race data not found in ' + file + ' or data/pfrl-db.js');
  const raceArticles = extractLiteral(src, 'const raceArticles') || {};
  const upcomingRaces = extractLiteral(src, 'const upcomingRaces') || [];
  return { src, dbSrc, DB, raceArticles, upcomingRaces };
}

export function loadRegister() {
  return extractLiteral(fs.readFileSync(path.join(ROOT, 'data', 'drivers.js'), 'utf8'), 'const DRIVERS =');
}

export function normTeam(x) {
  return String(x || 'Unknown')
    .replace(/^(Red Bull Racing).*$/, 'Red Bull').replace(/^(Racing Bulls).*$/, 'Racing Bulls')
    .replace(/^(Alpine).*$/, 'Alpine').replace(/^(Aston Martin).*$/, 'Aston Martin')
    .replace(/^(Williams).*$/, 'Williams').replace(/^(McLaren).*$/, 'McLaren')
    .replace(/^(Haas).*$/, 'Haas').replace(/^(Kick Sauber).*$/, 'Kick Sauber');
}

export const classified = r => r.status === 'Finished' && Number.isInteger(r.position);
export const sortPos = r => (classified(r) ? r.position : 100 + (r.status === 'DNF' ? 0 : r.status === 'DSQ' ? 1 : 2));
export const resultLabel = r => (classified(r) ? 'P' + r.position : r.status);

// Championship rounds of a season (Round 0 is a non-points round and is excluded).
export function seasonRows(DB, season, throughRound = Infinity) {
  return DB.results.filter(r => r.season === season && r.round >= 1 && r.round <= throughRound);
}
export function seasonRaces(DB, season) {
  return DB.races.filter(r => r.season === season && r.round >= 1).sort((a, b) => a.round - b.round);
}

export function standings(DB, season, throughRound = Infinity) {
  const rows = seasonRows(DB, season, throughRound);
  const D = new Map(), T = new Map();
  const get = (m, k, init) => (m.has(k) ? m.get(k) : (m.set(k, init()), m.get(k)));
  for (const r of rows) {
    const d = get(D, r.driver, () => ({ name: r.driver, points: 0, wins: 0, podiums: 0, starts: 0, best: 99, finishes: {}, teams: new Set() }));
    d.points += Number(r.points) || 0; d.starts++; d.teams.add(normTeam(r.team));
    if (classified(r)) {
      if (r.position === 1) d.wins++;
      if (r.position <= 3) d.podiums++;
      d.best = Math.min(d.best, r.position);
      d.finishes[r.position] = (d.finishes[r.position] || 0) + 1;
    }
    if (r.constructorEligible !== false) {
      const t = get(T, normTeam(r.team), () => ({ name: normTeam(r.team), points: 0, wins: 0, starts: 0, finishes: {} }));
      t.points += Number(r.points) || 0; t.starts++;
      if (classified(r)) { if (r.position === 1) t.wins++; t.finishes[r.position] = (t.finishes[r.position] || 0) + 1; }
    }
  }
  for (const a of DB.championshipAdjustments || []) {
    if (a.season !== season || a.round > throughRound) continue;
    if (D.has(a.driver)) D.get(a.driver).points += a.points;
    const t = T.get(normTeam(a.team)); if (t) t.points += a.points;
  }
  const countback = (a, b) => {
    for (let p = 1; p <= 20; p++) { const x = (b.finishes[p] || 0) - (a.finishes[p] || 0); if (x) return x; }
    return 0;
  };
  // Order: points, then countback (most wins, then seconds, thirds, ...) as confirmed by Mark on 4 Dec 2026, then name.
  const order = (a, b) => b.points - a.points || b.wins - a.wins || countback(a, b) || a.name.localeCompare(b.name);
  const drivers = [...D.values()].sort(order);
  const teams = [...T.values()].sort(order);
  const tiedWith = (list, i) => i > 0 && list[i - 1].points === list[i].points && countback(list[i - 1], list[i]) === 0 && list[i - 1].wins === list[i].wins;
  drivers.forEach((d, i) => { d.pos = tiedWith(drivers, i) ? drivers[i - 1].pos : i + 1; d.tieUnresolved = tiedWith(drivers, i) || (drivers[i + 1] && tiedWith(drivers, i + 1)); });
  teams.forEach((t, i) => { t.pos = i + 1; });
  return { drivers, teams, rows };
}

export function latestRound(DB, season) {
  return Math.max(...seasonRaces(DB, season).map(r => r.round));
}
export function seasonLength(upcomingRaces, DB, season) {
  return Math.max(latestRound(DB, season), ...upcomingRaces.filter(u => u.season === season).map(u => u.round));
}

export function fmtLap(sec) {
  if (!Number.isFinite(sec)) return '—';
  const m = Math.floor(sec / 60), s = (sec - m * 60).toFixed(3).padStart(6, '0');
  return m + ':' + s;
}

export function displayName(register, name) {
  return register.drivers[name]?.display || name;
}
