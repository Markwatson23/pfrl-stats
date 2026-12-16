#!/usr/bin/env node
// Builds the verified season-review fact sheet from the Stats Centre data.
// Run: node tools/season-review.mjs [--season 12] [--through 10]  -> factsheets/S12-season-review.md
// Rerun after every confirmed round; everything is recalculated from data/pfrl-db.js.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { ROOT, loadSite, loadRegister, standings, seasonRaces, latestRound, classified, sortPos, resultLabel, normTeam, fmtLap, displayName } from './lib.mjs';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const season = Number(arg('--season', 12));
const { DB, upcomingRaces } = loadSite();
const reg = loadRegister();
const N = n => displayName(reg, n);
const poss = n => N(n) + (N(n).endsWith('s') ? "'" : "'s");
const through = Number(arg('--through', latestRound(DB, season)));
const races = seasonRaces(DB, season).filter(r => r.round <= through);
const rows = DB.results.filter(r => r.season === season && r.round >= 1 && r.round <= through);
const total = Math.max(through, ...upcomingRaces.filter(u => u.season === season).map(u => u.round));
const st = standings(DB, season, through);
const dotdWinner = r => r.dotd || (!r.gameDotdExcluded && r.gameDotd) || null;
const prov = races.filter(r => r.provisional).map(r => `R${r.round} ${r.event}`);
let commit = 'unknown';
try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch {}

const out = [];
const p = (...l) => out.push(...l);
const table = (head, body) => p('| ' + head.join(' | ') + ' |', '|' + head.map(() => ' --- ').join('|') + '|', ...body.map(r => '| ' + r.join(' | ') + ' |'), '');
const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '—');
const avg = a => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : NaN);
const f1 = x => (Number.isFinite(x) ? x.toFixed(1) : '—');
const byRound = rd => rows.filter(r => r.round === rd).sort((a, b) => sortPos(a) - sortPos(b));
const raceOf = rd => races.find(r => r.round === rd);
const ev = rd => `R${rd} ${raceOf(rd)?.event}`;

// ---------- Header ----------
p(`# Verified fact sheet — Season ${season} review (through Round ${through})`, '');
p(`- **Data:** Race Control data at commit \`${commit}\`. Championship Rounds 1–${through} of ${total}. Generated ${new Date().toISOString().slice(0, 10)} by tools/season-review.mjs; rerun after each confirmed round.`);
p(`- **Status:** ${prov.length ? 'PROVISIONAL rounds included: ' + prov.join(', ') + '.' : 'All included rounds are final.'} ${through < total ? `Rounds ${through + 1}–${total} still to be added.` : 'Season complete.'}`);
p(`- **Round 0 (Spa-Francorchamps)** was a non-points event. It is excluded from every championship figure in this sheet and covered separately at the end.`);
p(`- **Names:** use the names shown here (display names from Race Control, e.g. Ash, WOO13Y, DeanSherman7). In articles Frobo is written Frobby, as in every article so far.`);
p(`- **Records:** Race Control holds Seasons 10–${season} only. Say "since Season 10" or "in the Race Control era", never "all-time" or "PFRL record".`, '');

// ---------- At a glance ----------
const winners = [...new Set(races.map(r => r.winner))];
const poles = [...new Set(races.map(r => r.pole).filter(Boolean))];
const dotds = races.map(dotdWinner).filter(Boolean);
const entrants = [...new Set(rows.map(r => r.driver))];
const dnfs = rows.filter(r => r.status === 'DNF').length, dsqs = rows.filter(r => r.status === 'DSQ').length;
p('## Season at a glance', '');
p(`- Rounds completed: ${through} of ${total}. Different winners: ${winners.length} (${winners.map(N).join(', ')}). Different pole sitters: ${poles.length} (${poles.map(N).join(', ')}).`);
p(`- Drivers who started at least one championship round: ${entrants.length}. Starts: ${rows.length}. Retirements: ${dnfs} DNF, ${dsqs} DSQ (${pct(dnfs + dsqs, rows.length)} of starts).`);
p(`- Leader after Round ${through}: ${N(st.drivers[0].name)} ${st.drivers[0].points}, ${st.drivers[0].points - st.drivers[1].points} clear of ${N(st.drivers[1].name)}. Constructors: ${st.teams[0].name} ${st.teams[0].points}, ${st.teams[0].points - st.teams[1].points} clear of ${st.teams[1].name}.`);
const poleWins = races.filter(r => r.pole && r.pole === r.winner).length;
p(`- Wins from pole: ${poleWins} of ${through}. Driver of the Day awards: ${dotds.length} of ${through} rounds.`, '');

// ---------- Round by round ----------
p('## Round by round', '');
p('Grid shown in brackets where recorded. Fastest lap was only recorded from Round 8. Dates were only recorded from Round 8.', '');
table(['Rd', 'Event', 'Winner', 'P2', 'P3', 'Pole', 'Fastest lap', 'Driver of the Day', 'Starters', 'Retirements'],
  races.map(r => {
    const res = byRound(r.round);
    const at = pos => { const x = res.find(y => classified(y) && y.position === pos); return x ? `${N(x.driver)}${x.grid ? ' (P' + x.grid + ')' : ''}` : '—'; };
    const ret = res.filter(x => !classified(x)).map(x => `${N(x.driver)} ${x.status}`).join(', ') || 'none';
    const fl = r.fastestLapDriver ? `${N(r.fastestLapDriver)}${r.fastestLap ? ' ' + fmtLap(r.fastestLap) : ''}` : 'not recorded';
    return [r.round, r.event + (r.provisional ? ' (prov.)' : ''), at(1), at(2), at(3), r.pole ? N(r.pole) : '—', fl, dotdWinner(r) ? N(dotdWinner(r)) : '—', res.length, ret];
  }));

// ---------- Progression ----------
const prog = races.map(r => ({ rd: r.round, s: standings(DB, season, r.round) }));
p('## Championship progression', '');
p('### Leader after each round', '');
table(['After', 'Drivers\' leader', 'Margin', 'Second', 'Constructors\' leader', 'Margin', 'Second'], prog.map(({ rd, s }) => [
  ev(rd), `${N(s.drivers[0].name)} ${s.drivers[0].points}`, s.drivers[0].points - s.drivers[1].points, `${N(s.drivers[1].name)} ${s.drivers[1].points}`,
  `${s.teams[0].name} ${s.teams[0].points}`, s.teams[0].points - s.teams[1].points, `${s.teams[1].name} ${s.teams[1].points}`]));
const topD = st.drivers.slice(0, 8);
p('### Drivers\' points after each round (current top eight)', '');
table(['Driver', ...prog.map(x => 'R' + x.rd)], topD.map(d => [N(d.name), ...prog.map(({ s }) => { const x = s.drivers.find(y => y.name === d.name); return x ? `${x.points} (P${x.pos})` : '—'; })]));
p('### Constructors\' points after each round', '');
table(['Team', ...prog.map(x => 'R' + x.rd)], st.teams.map(t => [t.name, ...prog.map(({ s }) => { const x = s.teams.find(y => y.name === t.name); return x ? `${x.points} (P${x.pos})` : '—'; })]));
p('The Round 9 one-point adjustments (Ash −1, Lukasz +1) were an error on the official graphic and were removed on 14 Dec 2026. They are not in any figure here.', '');

// ---------- Turning points ----------
p('## Championship turning points (calculated)', '');
const tp = [];
let prevD = null, prevT = null, prevMargin = null;
for (const { rd, s } of prog) {
  const L = s.drivers[0].name, TL = s.teams[0].name, m = s.drivers[0].points - s.drivers[1].points;
  if (prevD && L !== prevD) tp.push(`- After ${ev(rd)}: ${N(L)} took the drivers' lead from ${N(prevD)}.`);
  if (prevT && TL !== prevT) tp.push(`- After ${ev(rd)}: ${TL} took the constructors' lead from ${prevT}.`);
  if (!prevD) tp.push(`- After ${ev(rd)}: ${N(L)} led the drivers' championship; ${TL} led the constructors'.`);
  if (prevMargin !== null && L === prevD && Math.abs(m - prevMargin) >= 10) tp.push(`- After ${ev(rd)}: ${poss(L)} lead ${m > prevMargin ? 'grew' : 'shrank'} from ${prevMargin} to ${m} points.`);
  prevD = L; prevT = TL; prevMargin = m;
}
const leadRounds = {}; for (const { s } of prog) leadRounds[s.drivers[0].name] = (leadRounds[s.drivers[0].name] || 0) + 1;
const tLeadRounds = {}; for (const { s } of prog) tLeadRounds[s.teams[0].name] = (tLeadRounds[s.teams[0].name] || 0) + 1;
p(...tp, '');
p(`Rounds led (drivers): ${Object.entries(leadRounds).map(([k, v]) => `${N(k)} ${v}`).join(', ')}. Rounds led (constructors): ${Object.entries(tLeadRounds).map(([k, v]) => `${k} ${v}`).join(', ')}.`);
const maxM = prog.reduce((a, x) => { const m = x.s.drivers[0].points - x.s.drivers[1].points; return m > a.m ? { m, rd: x.rd, who: x.s.drivers[0].name } : a; }, { m: -1 });
p(`Largest drivers' lead at any point: ${maxM.m} points (${N(maxM.who)}, after ${ev(maxM.rd)}).`, '');

// ---------- Per-driver ----------
const drv = st.drivers.map(d => {
  const my = rows.filter(r => r.driver === d.name).sort((a, b) => a.round - b.round);
  const cls = my.filter(classified);
  const gains = my.filter(r => classified(r) && r.grid).map(r => r.grid - r.position);
  const polesN = races.filter(r => r.pole === d.name).length;
  const dotdN = races.filter(r => dotdWinner(r) === d.name).length;
  const flN = races.filter(r => r.fastestLapDriver === d.name).length;
  const best = my.filter(r => (r.points || 0) > 0).sort((a, b) => sortPos(a) - sortPos(b))[0];
  const teamsUsed = [...new Set(my.map(r => normTeam(r.team)))];
  const firstStart = my[0]?.round, lastStart = my[my.length - 1]?.round;
  let streak = 0, bestStreak = 0; for (const r of my) { if ((r.points || 0) > 0) { streak++; bestStreak = Math.max(bestStreak, streak); } else streak = 0; }
  return { d, my, cls, gains, polesN, dotdN, flN, best, teamsUsed, firstStart, lastStart, bestStreak,
    pointsFin: my.filter(r => (r.points || 0) > 0).length, dnf: my.filter(r => r.status === 'DNF').length, dsq: my.filter(r => r.status === 'DSQ').length,
    avgFin: avg(cls.map(r => r.position)), avgGrid: avg(my.filter(r => r.grid).map(r => r.grid)), net: gains.reduce((a, b) => a + b, 0) };
});
const noPts = DB.results.filter(r => r.season === season && r.round >= 1 && r.round <= through);
p('## Every driver: season summary', '');
table(['Pos', 'Name', 'Team(s)', 'Pts', 'Starts', 'Wins', 'Poles', 'Podiums', 'Points finishes', 'DNF/DSQ', 'Best', 'Avg finish', 'Avg grid', 'Net places', 'DOTD'],
  drv.map(x => [x.d.tieUnresolved ? x.d.pos + '=' : x.d.pos, N(x.d.name), x.teamsUsed.join(' / '), x.d.points, x.my.length, x.d.wins, x.polesN, x.d.podiums,
    `${x.pointsFin} (${pct(x.pointsFin, x.my.length)})`, `${x.dnf}/${x.dsq}`, x.d.best < 99 ? 'P' + x.d.best : '—', f1(x.avgFin), f1(x.avgGrid), (x.net > 0 ? '+' : '') + x.net, x.dotdN]));
p('Net places = grid minus finish, summed over classified finishes with a recorded grid. Miami grids were reconstructed from position-change arrows.', '');
p('### Round-by-round results per driver', '');
table(['Name', ...races.map(r => 'R' + r.round), 'Pts'], drv.map(x => [N(x.d.name), ...races.map(r => { const y = x.my.find(z => z.round === r.round); return y ? resultLabel(y) : '—'; }), x.d.points]));
p('### Driver notes (one line each, all calculated)', '');
for (const x of drv) {
  const bits = [];
  bits.push(`P${x.d.pos} on ${x.d.points} pts from ${x.my.length} start${x.my.length === 1 ? '' : 's'} (${x.teamsUsed.join(' / ')}; first start R${x.firstStart}${x.lastStart !== x.firstStart ? ', latest R' + x.lastStart : ''})`);
  if (x.d.wins) bits.push(`${x.d.wins} win${x.d.wins > 1 ? 's' : ''} (${x.my.filter(r => r.position === 1 && classified(r)).map(r => r.event).join(', ')})`);
  if (x.polesN) bits.push(`${x.polesN} pole${x.polesN > 1 ? 's' : ''} (${races.filter(r => r.pole === x.d.name).map(r => r.event).join(', ')})`);
  if (x.d.podiums && x.d.podiums !== x.d.wins) bits.push(`${x.d.podiums} podium${x.d.podiums > 1 ? 's' : ''}`);
  if (x.best) bits.push(`best result ${resultLabel(x.best)} at ${x.best.event}${x.best.grid ? ' from P' + x.best.grid : ''}`);
  if (x.bestStreak >= 3) bits.push(`longest points run ${x.bestStreak} starts`);
  if (x.dotdN) bits.push(`Driver of the Day ×${x.dotdN} (${races.filter(r => dotdWinner(r) === x.d.name).map(r => r.event).join(', ')})`);
  if (x.dnf + x.dsq) bits.push(`${x.dnf ? x.dnf + ' DNF' : ''}${x.dnf && x.dsq ? ', ' : ''}${x.dsq ? x.dsq + ' DSQ' : ''}`);
  if (!x.d.points) bits.push('no points yet');
  p(`- **${N(x.d.name)}:** ${bits.join('; ')}.`);
}
p('');

// ---------- Constructors ----------
p('## Constructors and their drivers', '');
for (const t of st.teams) {
  const tr = rows.filter(r => normTeam(r.team) === t.name && r.constructorEligible !== false);
  const byD = {}; for (const r of tr) { byD[r.driver] ??= { pts: 0, starts: 0 }; byD[r.driver].pts += r.points || 0; byD[r.driver].starts++; }
  const tpod = tr.filter(r => classified(r) && r.position <= 3).length;
  const tpole = races.filter(r => tr.some(x => x.round === r.round && x.driver === r.pole)).length;
  const raceSum = tr.reduce((a, r) => a + (r.points || 0), 0);
  const adj = t.points - raceSum;
  p(`- **P${t.pos} ${t.name} — ${t.points} pts** (${t.wins} win${t.wins === 1 ? '' : 's'}, ${tpod} podium${tpod === 1 ? '' : 's'}, ${tpole} pole${tpole === 1 ? '' : 's'}). ` +
    Object.entries(byD).sort((a, b) => b[1].pts - a[1].pts).map(([n, v]) => `${N(n)} ${v.pts} from ${v.starts} (${pct(v.pts, raceSum)})`).join(', ') + (adj ? `; adjustment ${adj > 0 ? '+' : ''}${adj}` : '') + '.');
}
p('');

// ---------- Team-mate head-to-heads ----------
p('## Team-mate head-to-heads', '');
p('Race: counts rounds both drove for the team; the higher classified driver scores; both retired is ignored. Qualifying: counts rounds where both have a recorded qualifying position.', '');
const h2h = [];
for (const t of st.teams) {
  const tr = rows.filter(r => normTeam(r.team) === t.name);
  const ds = [...new Set(tr.map(r => r.driver))];
  for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
    const a = ds[i], b = ds[j]; let ra = 0, rb = 0, qa = 0, qb = 0, shared = 0;
    for (const r of races) {
      const x = tr.find(y => y.round === r.round && y.driver === a), y = tr.find(z => z.round === r.round && z.driver === b);
      if (!x || !y) continue; shared++;
      if (classified(x) || classified(y)) { if (sortPos(x) < sortPos(y)) ra++; else rb++; }
      if (x.qual && y.qual) { if (x.qual < y.qual) qa++; else qb++; }
    }
    if (shared) h2h.push([t.name, `${N(a)} v ${N(b)}`, shared, `${ra}–${rb}`, qa + qb ? `${qa}–${qb}` : '—']);
  }
}
table(['Team', 'Pairing', 'Shared rounds', 'Race', 'Qualifying'], h2h);

// ---------- Gains and standouts ----------
p('## Biggest single-race gains (grid to finish)', '');
const allG = rows.filter(r => classified(r) && r.grid).map(r => ({ r, g: r.grid - r.position })).sort((a, b) => b.g - a.g || a.r.position - b.r.position).slice(0, 12);
table(['Driver', 'Round', 'Grid', 'Finish', 'Gain'], allG.map(({ r, g }) => [N(r.driver), ev(r.round), 'P' + r.grid, 'P' + r.position, '+' + g]));
p('Miami (R9) grids were reconstructed; treat Miami gains as approximate.', '');
p('## Standout performances (calculated)', '');
const so = [];
for (const r of races) {
  const w = byRound(r.round).find(x => classified(x) && x.position === 1);
  if (w && w.grid && w.grid >= 3) so.push(`- ${N(w.driver)} won ${r.event} from P${w.grid}.`);
  for (const x of byRound(r.round)) if (classified(x) && x.position <= 3 && x.grid && x.grid - x.position >= 6) so.push(`- ${N(x.driver)} finished P${x.position} at ${r.event} from P${x.grid}.`);
}
const firstPod = {}; for (const r of races) for (const x of byRound(r.round)) if (classified(x) && x.position <= 3 && !firstPod[x.driver]) firstPod[x.driver] = r;
for (const [d, r] of Object.entries(firstPod)) so.push(`- First podium of the season for ${N(d)}: ${r.event} (R${r.round}).`);
const firstPts = {}; for (const r of races) for (const x of byRound(r.round)) if ((x.points || 0) > 0 && !firstPts[x.driver]) firstPts[x.driver] = r;
p(...[...new Set(so)], '');

// ---------- Consistency ----------
p('## Consistency (drivers with five or more starts)', '');
const cons = drv.filter(x => x.my.length >= 5).map(x => {
  const pos = x.cls.map(r => r.position), m = avg(pos), sd = Math.sqrt(avg(pos.map(v => (v - m) ** 2)));
  return [N(x.d.name), x.my.length, pct(x.pointsFin, x.my.length), pct(x.d.podiums, x.my.length), f1(m), f1(sd), f1(x.d.points / x.my.length)];
}).sort((a, b) => parseFloat(b[6]) - parseFloat(a[6]));
table(['Name', 'Starts', 'Points-finish rate', 'Podium rate', 'Avg finish', 'Spread (SD)', 'Pts per start'], cons);
p('Spread is the standard deviation of classified finishing positions: lower means more consistent.', '');

// ---------- Comparisons with earlier seasons ----------
p('## Comparison with Seasons 10 and 11 (Race Control era)', '');
const cmp = [];
for (const s of [10, 11]) {
  const sr = seasonRaces(DB, s); if (!sr.length) continue;
  const n = Math.min(through, sr.length);
  const full = standings(DB, s), same = standings(DB, s, n);
  const frozen = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', `S${s}.json`), 'utf8'));
  const ok = frozen.drivers[0].driver === full.drivers[0].name && frozen.drivers[0].points === full.drivers[0].points;
  const w = new Set(sr.map(r => r.winner)).size;
  const pw = sr.filter(r => r.pole && r.pole === r.winner).length;
  cmp.push([`S${s}`, sr.length, `${N(full.drivers[0].name)} ${full.drivers[0].points} (${full.drivers[0].wins} wins)`, full.drivers[0].points - full.drivers[1].points,
    `after ${n}: ${N(same.drivers[0].name)} ${same.drivers[0].points}, +${same.drivers[0].points - same.drivers[1].points}`, w, `${pw}/${sr.length}`, full.teams[0].name + ' ' + full.teams[0].points, ok ? 'matches frozen file' : 'CHECK']);
}
const done = through >= total;
cmp.push([done ? `S${season}` : `S${season} (so far)`, `${through} of ${total}`, done ? `${N(st.drivers[0].name)} ${st.drivers[0].points} (${st.drivers[0].wins} wins)${prov.length ? ', provisional until ' + prov.join(', ') + ' is final' : ''}` : `not decided (leader ${N(st.drivers[0].name)} ${st.drivers[0].points}, ${st.drivers[0].wins} wins)`, done ? st.drivers[0].points - st.drivers[1].points : '—',
  `after ${through}: ${N(st.drivers[0].name)} ${st.drivers[0].points}, +${st.drivers[0].points - st.drivers[1].points}`, winners.length, `${poleWins}/${through}`, st.teams[0].name + ' ' + st.teams[0].points + (done ? '' : ' (leading)'), '—']);
table(['Season', 'Rounds', 'Champion (pts, wins)', 'Title margin', 'Leader at the same stage (lead)', 'Different winners', 'Wins from pole', 'Constructors\' champion', 'Check'], cmp);
// Career wins across the Stats Centre era (championship rounds only)
const career = {};
for (const s of [10, 11, season]) for (const r of seasonRaces(DB, s).filter(x => s !== season || x.round <= through)) { career[r.winner] = (career[r.winner] || 0) + 1; }
p(`Championship wins, Seasons 10–${season} (Round 0 excluded): ${Object.entries(career).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${N(k)} ${v}`).join(', ')}.`, '');
p('Seasons 10 and 11 had different calendars and points totals; compare positions and wins rather than raw points across seasons.', '');

// ---------- Round 0 ----------
const r0 = DB.races.find(r => r.season === season && r.round === 0);
if (r0) {
  const res0 = DB.results.filter(r => r.season === season && r.round === 0).sort((a, b) => sortPos(a) - sortPos(b));
  p('## Round 0: Spa-Francorchamps (non-points, separate from all championship figures)', '');
  p(`Winner ${N(r0.winner)} from pole (${N(r0.pole)}); Driver of the Day ${dotdWinner(r0) ? N(dotdWinner(r0)) : '—'}. ${res0.length} starters.`, '');
  p(res0.map(r => `${resultLabel(r)} ${N(r.driver)}${r.grid ? ' (from P' + r.grid + ')' : ''}`).join(' · '), '');
  const w0 = races.filter(r => r.winner === r0.winner).length;
  p(`Wording for ${N(r0.winner)}: "${w0} wins this season" for championship wins; "${w0 + 1} including the Round 0 Spa race" when including it. Never a bare total.`, '');
}

// ---------- Gaps ----------
p('## Data gaps and things not to state as fact', '');
p('- Fastest laps and race dates were not recorded for Rounds 1–7.');
p('- Miami (R9) grid positions were reconstructed from position-change arrows.');
p('- The old Ash −1 / Lukasz +1 adjustments were removed (an error on the official graphic, 14 Dec 2026): figures with Ash 100 or Lukasz 40 are out of date.');
p('- Reasons for retirements, penalties and incidents are not in the data unless a driver said them (then attribute).');
p('- Records are Season 10 onwards only (the seasons held in Race Control).');
if (prov.length) p(`- ${prov.join(', ')} provisional: describe as provisional.`);
p('');

const file = path.join(ROOT, 'factsheets', `S${season}-season-review.md`);
fs.writeFileSync(file, out.join('\n'));
console.log('Wrote ' + path.relative(ROOT, file));
