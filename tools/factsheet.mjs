#!/usr/bin/env node
// Builds the verified fact sheet for the next race preview (or a named round).
// Run: node tools/factsheet.mjs [--season 12] [--round 11]  -> factsheets/S12-R11-<Event>.md and .json
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  ROOT, POINTS, MAX_RACE, MAX_TEAM_RACE, loadSite, loadRegister, standings, seasonRaces, latestRound,
  seasonLength, classified, sortPos, resultLabel, normTeam, fmtLap, displayName,
} from './lib.mjs';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const season = Number(arg('--season', 12));
const { DB, upcomingRaces, raceArticles } = loadSite();
const reg = loadRegister();
const N = name => displayName(reg, name);
const last = latestRound(DB, season);
const round = Number(arg('--round', last + 1));
const next = upcomingRaces.find(u => u.season === season && u.round === round) || { season, round, event: arg('--event', 'TBC') };
const total = seasonLength(upcomingRaces, DB, season);
const remainingRaces = total - last;
const remaining = remainingRaces * MAX_RACE;
const after = remainingRaces - 1;
const st = standings(DB, season, last);
const races = seasonRaces(DB, season);
const rows = st.rows;
const provisional = races.filter(r => r.provisional).map(r => `R${r.round} ${r.event}`);
let commit = 'unknown';
try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch {}

const out = [];
const p = (...l) => out.push(...l);
const table = (head, body) => { p('| ' + head.join(' | ') + ' |', '|' + head.map(() => ' --- ').join('|') + '|', ...body.map(r => '| ' + r.join(' | ') + ' |'), ''); };
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const eventInfo = reg.events?.[next.event] || {};

// ---------- Header ----------
p(`# Verified fact sheet — Season ${season} Round ${round}: ${eventInfo.grandPrix || next.event}`, '');
p(`- **Race:** ${next.track || next.event}${next.start ? ' · ' + new Date(next.start).toUTCString().replace(':00 GMT', ' UK') : ''}${next.format ? ' · ' + next.format : ''}`);
p(`- **Data:** Stats Centre data at commit \`${commit}\`, results through Round ${last} (${races.find(r => r.round === last)?.event}). Generated ${new Date().toISOString().slice(0, 10)} by tools/factsheet.mjs.`);
p(`- **Status:** ${provisional.length ? 'PROVISIONAL rounds included: ' + provisional.join(', ') + '. Any change to these results changes the figures below; regenerate.' : 'All rounds final.'}`);
p(`- **Rounds left:** ${remainingRaces} (this race${after ? ' and ' + upcomingRaces.filter(u => u.season === season && u.round > round).map(u => u.event).join(', ') : ''}) · ${remaining} points still available per driver (${MAX_RACE} per race), ${remainingRaces * MAX_TEAM_RACE} per team.`);
p(`- **Scoring:** P1–P15: ${POINTS.join(', ')}. No fastest-lap bonus. Round 0 (Spa) is a non-points race and is excluded from all championship figures here.`);
p(`- **Ties (drivers and constructors):** countback — most wins, then most second places, then thirds, and so on.`, '');

p('## How to use this sheet', '');
p('Every number below is calculated from the Stats Centre race data. Use these figures exactly; do not recalculate from older articles.');
p('Use the driver names in the "Name to use" column. Do not invent quotes, incidents or statistics. Do not mention missing interview responses, registration or check-in.', '');

// ---------- Standings ----------
p('## Drivers\' championship', '');
table(['Pos', 'Name to use', 'Team', 'Points', 'Gap to leader', 'Wins', 'Podiums', 'Starts', 'Best'], st.drivers.filter(d => d.points > 0).map(d => [
  d.pos + (d.tieUnresolved ? '=' : ''), N(d.name), [...d.teams].join(' / '), d.points, d.pos === 1 ? '—' : '−' + (st.drivers[0].points - d.points), d.wins, d.podiums, d.starts, d.best < 99 ? 'P' + d.best : '—']));
const zero = st.drivers.filter(d => d.points === 0).map(d => N(d.name));
if (zero.length) p(`No points yet: ${zero.join(', ')}.`, '');
const adj = (DB.championshipAdjustments || []).filter(a => a.season === season);
if (adj.length) p(`Totals include ${adj.map(a => `${N(a.driver)} ${signed(a.points)}`).join(', ')}: adjustments that reconcile with the official standings graphic; their source round is unconfirmed. Do not mention them in articles.`, '');

p('## Constructors\' championship', '');
table(['Pos', 'Team', 'Points', 'Gap to leader', 'Gap to team ahead', 'Wins'], st.teams.map((t, i) => [t.pos, t.name, t.points, i ? '−' + (st.teams[0].points - t.points) : '—', i ? '−' + (st.teams[i - 1].points - t.points) : '—', t.wins]));

// ---------- Title maths ----------
const leader = st.drivers[0];
const contenders = st.drivers.filter(d => leader.points - d.points <= remaining);
p('## Drivers\' title: mathematical position', '');
p(`Still in contention: ${contenders.map(d => `**${N(d.name)}** ${d.points}`).join(', ')}. ${st.drivers.filter(d => !contenders.includes(d) && d.points > 0).slice(0, 2).map(d => `${N(d.name)} (−${leader.points - d.points})`).join(' and ')}${st.drivers.length > contenders.length ? ' and everyone below are out (gap larger than ' + remaining + ').' : ''}`, '');

// Clinch: leader L after this race is champion if, for each rival, rival cannot finish ahead or level-and-ahead-on-wins.
const clinchedVs = (gapAfter, lWinsAfter, rWinsAfter) => {
  const maxGain = after * MAX_RACE;
  if (gapAfter > maxGain) return true;
  if (gapAfter < maxGain) return false;
  // Exactly level if rival wins every remaining race and leader scores nothing: tie-break on wins.
  return lWinsAfter > rWinsAfter + after;
};
const label = i => (i < POINTS.length ? 'P' + (i + 1) : 'No score');
const ranges = arr => {
  if (!arr.length) return 'cannot stop it';
  const out = []; let s = arr[0], e = arr[0];
  for (const x of arr.slice(1)) { if (x === e + 1) { e = x; continue; } out.push([s, e]); s = e = x; }
  out.push([s, e]);
  return out.map(([a, b]) => (a === b ? label(a) : label(a) + '–' + label(b))).join(', ');
};
if (contenders.length > 1 && after >= 1) {
  const rivals = contenders.slice(1);
  p(`${N(leader.name)} is champion after this race if he leaves it more than ${after * MAX_RACE} points clear of every rival (exactly ${after * MAX_RACE} also suffices when he would still win the countback). The table shows, for each finishing position of ${N(leader.name)}, the rival positions that would **keep the title open**. Any one rival keeping it open sends it to the next round.`, '');
  const body = [];
  for (let l = 0; l <= POINTS.length; l++) {
    const lp = l < POINTS.length ? POINTS[l] : 0;
    const row = [label(l)];
    for (const r of rivals) {
      const open = [];
      for (let x = 0; x < POINTS.length; x++) {
        if (x === l) continue;
        const gap = leader.points + lp - (r.points + POINTS[x]);
        if (!clinchedVs(gap, leader.wins + (l === 0 ? 1 : 0), r.wins + (x === 0 ? 1 : 0))) open.push(x);
      }
      row.push(ranges(open));
    }
    body.push(row);
  }
  table([`${N(leader.name)} finishes`, ...rivals.map(r => `Open if ${N(r.name)} finishes`)], body);
  const winClinch = body[0].slice(1).every(c => c === 'cannot stop it');
  const settled = body.filter(r => r.slice(1).every(c => c === 'cannot stop it')).map(r => r[0]);
  const onlyOne = body.filter(r => r.slice(1).filter(c => c !== 'cannot stop it').length === 1 && r.slice(1).some(c => c === 'P1')).map(r => r[0]);
  p(`Headline facts: ${winClinch ? `a win for ${N(leader.name)} settles the title. ` : ''}${settled.length > 1 ? `So does ${settled.slice(1).join(' or ')} whatever the rivals do. ` : ''}${onlyOne.length ? `${onlyOne.join(' or ')} settles it unless ${N(rivals[body.findIndex(r => r[0] === onlyOne[0]) >= 0 ? body.find(r => r[0] === onlyOne[0]).slice(1).findIndex(c => c === 'P1') : 0].name)} wins. ` : ''}${rivals.map(r => `${N(r.name)} must outscore ${N(leader.name)} by at least ${leader.points - r.points - after * MAX_RACE + (leader.wins > r.wins + remainingRaces ? 1 : 0)} points here to keep it alive`).join('; ')}.`, '');
}

p('## Constructors\' title: mathematical position', '');
const tl = st.teams[0];
const tcont = st.teams.filter(t => tl.points - t.points <= remainingRaces * MAX_TEAM_RACE);
p(`In contention (gap ≤ ${remainingRaces * MAX_TEAM_RACE}): ${tcont.map(t => `${t.name} ${t.points}`).join(', ')}.`);
if (after >= 1 && tcont.length > 1) {
  const need = after * MAX_TEAM_RACE;
  for (const t of tcont) {
    const margins = tcont.filter(x => x !== t).map(x => ({ x, m: need - (t.points - x.points) + 1 }));
    const binding = margins.sort((a, b) => b.m - a.m)[0];
    if (binding.m > MAX_TEAM_RACE) { p(`- **${t.name}** cannot clinch this round.`); continue; }
    p(`- **${t.name}** clinch this round only by outscoring ${binding.x.name} by ${binding.m} or more${binding.m > 0 ? ` (at best ${MAX_TEAM_RACE} v ${MAX_TEAM_RACE - binding.m}: a 1-2 with ${binding.x.name} scoring ${MAX_TEAM_RACE - binding.m} or fewer)` : ''}, while finishing more than ${need} clear of every other team.`);
  }
  // A chasing team must stay within reach of EVERY team ahead of it, not just the leader.
  // A points tie after the final round goes to countback; the chaser is assumed to lose it (strict +1),
  // which is exact whenever the team ahead has at least as many wins as the chaser could reach.
  for (const t of tcont.slice(1)) {
    const ahead = tcont.filter(x => x.points > t.points || (x.points === t.points && tcont.indexOf(x) < tcont.indexOf(t)));
    // Tie after the final round goes to countback. The chaser surely wins it only if it already has more
    // wins than the team ahead could reach; otherwise assume it loses (exact for this check's cases).
    const chaserWinsTie = x => t.wins > x.wins + remainingRaces;
    const all = ahead.map(x => ({ x, must: x.points - t.points - need + (chaserWinsTie(x) ? 0 : 1) }));
    const reqs = all.filter(r => r.must > 0);
    if (!reqs.length) {
      // Still alive unless a team ahead outscores them by enough to clinch against them.
      const threats = all.map(r => ({ x: r.x, by: (r.x.points - t.points >= 0 ? need - (r.x.points - t.points) + (chaserWinsTie(r.x) ? 1 : 0) : 0) })).filter(r => r.by <= MAX_TEAM_RACE);
      p(`- **${t.name}** (−${tl.points - t.points}) ${threats.length ? `stay in contention unless ${threats.map(r => `${r.x.name} outscore them by ${r.by} or more`).join(' or ')}` : 'remain in contention whatever happens this round'}.`);
      continue;
    }
    const txt = reqs.map(r => `${r.x.name} by ${r.must} or more`).join(' and ');
    const impossible = reqs.some(r => r.must > MAX_TEAM_RACE);
    p(`- **${t.name}** (−${tl.points - t.points}) stay mathematically alive after this race only by outscoring ${txt}${impossible ? ' (impossible)' : ''}. Finishing level on points would be decided on countback, so the figures include one extra point.`);
  }
}
p('');

// ---------- Battles ----------
p('## Close battles', '');
const battles = [];
for (const [list, gapMax, kind] of [[st.drivers.filter(d => d.points > 0), 4, 'Drivers'], [st.teams, 10, 'Constructors']]) {
  let grp = [list[0]];
  const flush = () => { if (grp.length > 1) battles.push(`${kind} P${grp[0].pos}${grp[grp.length - 1].pos !== grp[0].pos ? '–P' + grp[grp.length - 1].pos : '='}: ` + grp.map(x => `${kind === 'Drivers' ? N(x.name) : x.name} ${x.points}`).join(', ') + ` (${grp[0].points - grp[grp.length - 1].points} pts)`); };
  for (let i = 1; i < list.length; i++) { if (list[i - 1].points - list[i].points <= gapMax) grp.push(list[i]); else { flush(); grp = [list[i]]; } }
  flush();
}
for (let i = 1; i < Math.min(6, st.drivers.length); i++) { const a = st.drivers[i - 1], b = st.drivers[i]; if (a.points - b.points <= 20) battles.push(`Drivers P${a.pos} v P${b.pos}: ${N(a.name)} ${a.points}, ${N(b.name)} ${b.points} (${a.points - b.points} pts)`); }
p(`Drivers within 4 points of the car ahead, constructors within 10, and top-six driver gaps of 20 or less.`, '');
p(...battles.map(b => '- ' + b), '');

// ---------- Form & every driver ----------
const recent = races.slice(-5).map(r => r.round);
p(`## Every Season ${season} driver: form and key facts`, '');
p(`Last five rounds: ${races.slice(-5).map(r => 'R' + r.round + ' ' + r.event).join(', ')}. "—" means did not start.`, '');
const prevVisits = name => DB.results.filter(r => r.driver === name && r.event === next.event && !(r.season === season && r.round === 0));
const active = st.drivers.filter(d => rows.some(r => r.driver === d.name && recent.includes(r.round)));
const nb = d => { const i = st.drivers.indexOf(d); const ah = st.drivers[i - 1], be = st.drivers[i + 1]; return [ah ? `${N(ah.name)} (${ah.points - d.points})` : '—', be ? `${N(be.name)} (${d.points - be.points})` : '—']; };
table(['Name to use', 'Team', 'Pos · Pts', ...recent.map(r => 'R' + r), 'Pts last 5', 'Car ahead (gap)', 'Car behind (gap)', `${next.event} before`], active.map(d => {
  const byRound = recent.map(rd => { const x = rows.find(r => r.round === rd && r.driver === d.name); return x ? resultLabel(x) : '—'; });
  const pts5 = rows.filter(r => r.driver === d.name && recent.includes(r.round)).reduce((s, r) => s + (r.points || 0), 0);
  const visits = prevVisits(d.name).map(r => `S${r.season} ${resultLabel(r)}${Number.isFinite(r.grid) ? ' from P' + r.grid : ''}`).join('; ') || 'none';
  return [N(d.name), [...d.teams].pop(), `P${d.pos} · ${d.points}`, ...byRound, pts5, ...nb(d), visits];
}));
const inactive = st.drivers.filter(d => !active.includes(d));
if (inactive.length) p(`Not started in the last five rounds: ${inactive.map(d => { const lastRow = rows.filter(r => r.driver === d.name).sort((a, b) => b.round - a.round)[0]; return `${N(d.name)} (${d.points} pts, last raced R${lastRow.round} ${lastRow.event}, ${resultLabel(lastRow)})`; }).join('; ')}.`, '');

// ---------- Head-to-heads ----------
const h2h = (a, b) => {
  let wa = 0, wb = 0, list = [];
  for (const rd of races.map(r => r.round)) {
    const x = rows.find(r => r.round === rd && r.driver === a), y = rows.find(r => r.round === rd && r.driver === b);
    if (!x || !y || (!classified(x) && !classified(y))) continue;
    const aw = sortPos(x) < sortPos(y); aw ? wa++ : wb++; list.push(aw ? 'A' : 'B');
  }
  return { wa, wb, list };
};
// ---------- Team form ----------
p('## Constructors: form over the last five rounds', '');
p('Race points per round (championship adjustments are not tied to a round, so they are left out here).', '');
{
  const tf = st.teams.map(t => {
    const per = recent.map(rd => rows.filter(r => r.round === rd && r.team === t.name && r.constructorEligible !== false).reduce((a, r) => a + (r.points || 0), 0));
    return { t, per, sum: per.reduce((a, b) => a + b, 0) };
  });
  table(['Pos · Team', ...recent.map(rd => 'R' + rd), 'Last 5'], tf.map(x => [`P${x.t.pos} · ${x.t.name}`, ...x.per.map(String), String(x.sum)]));
  const best = [...tf].sort((a, b) => b.sum - a.sum)[0];
  p(`Top scorer over the last five rounds: ${best.t.name} (${best.sum}).`, '');
}

p('## Head-to-head this season', '');
p('Counts races both started; the higher classified driver scores; races where both retired are ignored.', '');
const pairs = [];
for (let i = 0; i < contenders.length; i++) for (let j = i + 1; j < contenders.length; j++) pairs.push([contenders[i].name, contenders[j].name, 'Title rivals']);
const teamDrivers = {};
for (const r of rows) (teamDrivers[normTeam(r.team)] ||= new Map()).set(r.driver, ((teamDrivers[normTeam(r.team)].get(r.driver)) || 0) + 1);
for (const [team, m] of Object.entries(teamDrivers)) {
  const ds = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  if (ds.length === 2) { const [a, b] = ds.sort((x, y) => st.drivers.findIndex(d => d.name === x) - st.drivers.findIndex(d => d.name === y)); if (h2h(a, b).list.length) pairs.push([a, b, team + ' team-mates']); }
}
table(['Pairing', 'Record', 'Last 3', 'Context'], pairs.map(([a, b, ctx]) => {
  const h = h2h(a, b);
  return [`${N(a)} v ${N(b)}`, `${h.wa}–${h.wb}`, h.list.slice(-3).map(x => (x === 'A' ? N(a) : N(b))).join(', ') || '—', ctx];
}));

// ---------- Venue history ----------
const venueRaces = DB.races.filter(r => r.event === next.event && r.round !== 0).sort((a, b) => a.season - b.season);
p(`## PFRL history at ${next.event}`, '');
if (!venueRaces.length) p('No previous PFRL race at this venue.', '');
for (const vr of venueRaces) {
  const vrows = DB.results.filter(r => r.season === vr.season && r.round === vr.round).sort((a, b) => sortPos(a) - sortPos(b));
  const fl = vrows.filter(r => Number.isFinite(r.bestlap)).sort((a, b) => a.bestlap - b.bestlap)[0];
  p(`**Season ${vr.season}, Round ${vr.round}** — winner ${N(vr.winner)}, pole ${N(vr.pole)}${vr.dotd ? ', DOTD ' + N(vr.dotd) : ''}${fl ? `, fastest race lap ${N(fl.driver)} ${fmtLap(fl.bestlap)}` : ''}. Teams shown are that season's.`, '');
  table(['Result', 'Driver', 'Team then', 'Grid'], vrows.map(r => [resultLabel(r), N(r.driver), r.team, Number.isFinite(r.grid) ? 'P' + r.grid : '—']));
}
const neverHere = st.drivers.filter(d => !prevVisits(d.name).length).map(d => N(d.name));
p(`Season ${season} drivers with no previous PFRL start here: ${neverHere.join(', ') || 'none'}.`, '');
p('Lap times from earlier seasons were set in a different game version; do not compare them with this season\'s times.', '');

// ---------- Records worth quoting ----------
p('## Season records and streaks', '');
const lines = [];
const winners = st.drivers.filter(d => d.wins).map(d => `${N(d.name)} ${d.wins}`);
lines.push(`Winners this season (Rounds 1–${last}): ${winners.join(', ')}.`);
const poles = {}; for (const r of races) poles[r.pole] = (poles[r.pole] || 0) + 1;
lines.push(`Poles: ${Object.entries(poles).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${N(k)} ${v}`).join(', ')}.`);
for (const d of st.drivers.slice(0, 6)) {
  const seq = races.map(r => rows.find(x => x.round === r.round && x.driver === d.name)).filter(Boolean);
  let pod = 0; for (let i = seq.length - 1; i >= 0 && classified(seq[i]) && seq[i].position <= 3; i--) pod++;
  let pts = 0; for (let i = seq.length - 1; i >= 0 && seq[i].points > 0; i--) pts++;
  const run = (n, what) => (n === 1 ? `${what} last time out` : n ? `${what} in each of the last ${n} starts` : `no ${what === 'on the podium' ? 'podium' : 'points'} last time out`);
  lines.push(`${N(d.name)}: podiums ${d.podiums} from ${d.starts} starts; ${run(pod, 'on the podium')}; ${run(pts, 'points')}.`);
}
const zeroRound = DB.races.find(r => r.season === season && r.round === 0);
if (zeroRound) lines.push(`Round 0 (${zeroRound.event}, non-points) was won by ${N(zeroRound.winner)} from pole. Championship win counts above exclude it; career totals on driver pages include it. Say "${leader.wins} wins this season" or "${leader.wins + (zeroRound.winner === leader.name ? 1 : 0)} including the Round 0 ${zeroRound.event} race", never a bare total.`);
p(...lines.map(l => '- ' + l), '');

// ---------- Last race summary ----------
const lr = races.find(r => r.round === last);
const lrows = rows.filter(r => r.round === last).sort((a, b) => sortPos(a) - sortPos(b));
p(`## Last race: Round ${last} ${lr.event}${lr.provisional ? ' (provisional)' : ''}`, '');
p(`Winner ${N(lr.winner)} · pole ${N(lr.pole)} · fastest lap ${lr.fastestLapDriver ? N(lr.fastestLapDriver) + ' ' + fmtLap(lr.fastestLap) : '—'} · Driver of the Day ${lr.dotd ? N(lr.dotd) : lr.gameDotd && !lr.gameDotdExcluded ? N(lr.gameDotd) : 'not recorded'}${lr.mostOvertakes ? ' · most overtakes ' + N(lr.mostOvertakes) : ''}.`, '');
p(lrows.map(r => `${resultLabel(r)} ${N(r.driver)}${Number.isFinite(r.grid) && classified(r) && r.grid !== r.position ? ` (from P${r.grid})` : ''}`).join(' · '), '');

// ---------- Not established ----------
p('## Do not state as fact', '');
const caveats = [];
if (provisional.length) caveats.push(`${provisional.join(', ')} results are provisional; describe them as provisional.`);
if (adj.length) caveats.push('The source round of the one-point adjustments is unconfirmed; do not attribute those points to a race.');
caveats.push('Penalties, incidents and reasons for retirements unless they appear in the race data or a driver said them (then attribute them: "he reported…").');
caveats.push('Any driver\'s participation in the next race. Availability is not in this sheet.');
caveats.push('Lap-time comparisons across seasons.');
p(...caveats.map(c => '- ' + c), '');

const file = path.join(ROOT, 'factsheets', `S${season}-R${String(round).padStart(2, '0')}-${next.event.replace(/\W+/g, '-')}.md`);
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, out.join('\n'));
fs.writeFileSync(file.replace(/\.md$/, '.json'), JSON.stringify({ season, round, event: next.event, commit, throughRound: last, provisional, drivers: st.drivers.map(d => ({ name: d.name, display: N(d.name), pos: d.pos, points: d.points, wins: d.wins, podiums: d.podiums, starts: d.starts, teams: [...d.teams] })), teams: st.teams.map(t => ({ name: t.name, pos: t.pos, points: t.points, wins: t.wins })) }, null, 2));
console.log('Wrote ' + path.relative(ROOT, file));
