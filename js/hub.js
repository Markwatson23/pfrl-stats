// PFRL one-place hub (Dec 2026): a compact header and menu on every page, and compact, fully linked
// Home, Races, Race, Standings, Drivers, Teams and Articles pages. Older deep pages (driver, team,
// circuit, records, practice, explore, What's at stake, progression) keep working inside the same shell.
// Spaces for race data from Brad's PFRL Racing Director are placeholders only (marked "brad-slot").
(function () {
  'use strict';
  const STUDIO = 'https://pfrl-driver-studio.pfrlpaddock.workers.dev';
  const seasons = [...new Set(DB.races.map(r => r.season))].sort((a, b) => b - a);
  const current = seasons[0];
  const dn = n => (window.displayName ? displayName(n) : n);
  const colour = t => (window.pfrlTeamColour ? pfrlTeamColour(normTeam(t)) : '#b2a8a0');
  const stable = (s, through) => pfrlSeasonTable(Number(s), through ?? 99);
  const teamUrl = (t, s) => '#team/' + encodeURIComponent(normTeam(t)) + '/' + s;
  const reg = (typeof DRIVERS !== 'undefined' && DRIVERS.drivers) || {};
  const num = name => reg[name]?.number ?? null;
  const fin = r => r.status === 'Finished' && Number.isFinite(r.position);
  const roundsOf = s => DB.races.filter(r => r.season === s && r.round >= 1).sort((a, b) => a.round - b.round);
  const raceRows = r => DB.results.filter(x => x.season === r.season && x.round === r.round)
    .sort((a, b) => (fin(a) ? a.position : 99) - (fin(b) ? b.position : 99) || (a.sourceOrder || 0) - (b.sourceOrder || 0));
  const ukDate = d => d ? new Date(d + (d.length === 10 ? 'T12:00:00Z' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' }) : '';
  const gp = e => esc(e) + ' Grand Prix';

  // ---------- small building blocks ----------
  const dLink = (name, extra = '') => '<a class="hub-driver" href="' + driverUrl(name) + '">' + esc(dn(name)) + '</a>' + extra;
  const tLink = (team, s) => '<a class="hub-team" href="' + teamUrl(team, s) + '"><i style="--c:' + colour(team) + '"></i>' + esc(normTeam(team)) + '</a>';
  const rLink = (r, label) => '<a href="' + raceUrl(r) + '">' + (label || gp(r.event)) + '</a>';
  const prov = on => on ? ' <span class="hub-prov" title="Provisional">P</span>' : '';
  const chips = (items, active) => '<div class="hub-chips">' + items.map(([href, label]) => '<a href="' + href + '"' + (label === active ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') + '</div>';
  const seasonChips = (base, s, extra = []) => chips([...seasons.map(x => ['#' + base + '/' + x, 'Season ' + x]), ...extra], 'Season ' + s);
  const tbl = (cls, head, rows) => '<div class="hub-tablewrap"><table class="hub-table ' + cls + '" data-mobile-audited="true"><thead><tr>' + head.map(h => '<th' + (['Starts', 'Wins', 'Podiums', 'Pts', 'Pos', 'Gap', 'Grid', 'Qual', 'Finish', '+/−', 'Best lap', 'Time'].includes(h) ? ' class="n"' : '') + '>' + h + '</th>').join('') + '</tr></thead><tbody>' + (rows.length ? rows.join('') : '<tr><td colspan="' + head.length + '" class="muted">Nothing recorded yet.</td></tr>') + '</tbody></table></div>';
  const card = (title, body, more) => '<section class="hub-card"><div class="hub-card-head"><h2>' + title + '</h2>' + (more || '') + '</div>' + body + '</section>';
  const more = (href, label) => '<a class="hub-more" href="' + href + '">' + label + ' →</a>';
  const articles = r => raceArticles[r.season + '-' + r.round] || {};
  const articleLinks = (r, small) => {
    const a = articles(r);
    return [['preview', 'Preview'], ['review', 'Review'], ['replay', 'Race replay']].filter(([k]) => a[k])
      .map(([k, l]) => '<a class="hub-btn' + (small ? ' small' : '') + '" href="' + esc(a[k]) + '" target="_blank" rel="noopener noreferrer">' + l + ' ↗</a>').join('');
  };
  // Brad's Racing Director: reserved space only (no data yet)
  const bradSlot = (title, text) => '<div class="brad-slot"><b>' + title + '</b><span>' + text + '</span><small>Coming with the PFRL Racing Director by Bradley White</small></div>';
  const nextRace = () => upcomingRaces.filter(u => !DB.races.some(r => r.season === u.season && r.round === u.round) && Date.parse(u.start) > Date.now() - 3 * 3600e3).sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
  const latestRace = () => DB.races.filter(r => r.round >= 1).sort((a, b) => b.season - a.season || b.round - a.round)[0];
  const countdown = t => { const ms = Date.parse(t) - Date.now(); if (ms <= 0) return 'Racing now'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d ? 'in ' + d + ' day' + (d > 1 ? 's' : '') + (h ? ' ' + h + ' h' : '') : 'in ' + h + ' h ' + Math.floor(ms % 36e5 / 6e4) + ' min'; };
  const ukTime = t => new Date(t).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK';

  function standingsTable(s, limit, compact) {
    const st = stable(s), lead = st.drivers[0]?.points || 0;
    return tbl(compact ? 'hub-standings' : 'hub-standings full', compact ? ['#', 'Driver', 'Pts', 'Gap'] : ['#', 'Driver', 'Team', 'Starts', 'Wins', 'Pts', 'Gap'],
      st.drivers.slice(0, limit || 99).map((d, i) => '<tr><td class="pos">' + (i + 1) + '</td><td>' + dLink(d.name) + (compact ? '<small class="hub-sub"><i style="--c:' + colour(d.team) + '"></i>' + esc(d.team) + '</small>' : '') + '</td>' +
        (compact ? '' : '<td>' + tLink(d.team, s) + '</td><td class="n">' + d.starts + '</td><td class="n">' + d.wins + '</td>') +
        '<td class="n b">' + d.points + prov(d.prov) + '</td><td class="n muted">' + (i ? '−' + (lead - d.points) : 'Leader') + '</td></tr>'));
  }
  function teamsTable(s, limit) {
    const st = stable(s), lead = st.teams[0]?.points || 0;
    return tbl('hub-standings', ['#', 'Team', 'Wins', 'Pts', 'Gap'], st.teams.slice(0, limit || 99).map((t, i) =>
      '<tr><td class="pos">' + (i + 1) + '</td><td>' + tLink(t.name, s) + '<small class="hub-sub">' + [...t.drivers].map(d => dLink(d)).join(', ') + '</small></td><td class="n">' + t.wins + '</td><td class="n b">' + t.points + prov(t.prov) + '</td><td class="n muted">' + (i ? '−' + (lead - t.points) : 'Leader') + '</td></tr>'));
  }

  // ---------- pages ----------
  function home() {
    const nx = nextRace(), last = latestRace(), s = current;
    let myDriver = ''; try { myDriver = localStorage.getItem(myDriverKey) || ''; } catch { }
    const nextCard = nx ? card('Next race', '<div class="hub-next"><strong>' + gp(nx.event) + '</strong><span>' + ukTime(nx.start) + ' · ' + countdown(nx.start) + '</span><small>Season ' + nx.season + ' · Round ' + nx.round + (nx.format ? ' · ' + esc(nx.format) : '') + '</small></div><div class="hub-actions"><a class="hub-btn primary" href="#stakes/' + nx.season + '">What\'s at stake</a>' + articleLinks(nx) + '<a class="hub-btn" href="#practice">Practice</a></div>')
      : card('Next race', '<p class="muted">The next season\'s calendar is coming soon.</p>');
    let lastCard = '';
    if (last) {
      const rows = raceRows(last), podium = rows.filter(r => fin(r) && r.position <= 3);
      lastCard = card('Latest result', '<div class="hub-race-title">' + rLink(last) + '<small>' + ukDate(last.date) + ' · S' + last.season + ' R' + last.round + (last.provisional ? ' · <span class="hub-prov-text">Provisional</span>' : '') + '</small></div>' +
        '<ol class="hub-podium">' + podium.map(r => '<li><span>P' + r.position + '</span>' + dLink(r.driver) + '<small><i style="--c:' + colour(r.team) + '"></i>' + esc(normTeam(r.team)) + '</small></li>').join('') + '</ol>' +
        '<div class="hub-facts">' + [['Pole', last.pole], ['Fastest lap', last.fastestLapDriver ? last.fastestLapDriver + ' · ' + lapTime(last.fastestLap) : null], ['Driver of the Day', last.dotd || last.gameDotd]].filter(x => x[1]).map(([k, v]) => '<span><small>' + k + '</small>' + esc(dn(String(v).split(' · ')[0])) + (String(v).includes(' · ') ? ' · ' + esc(String(v).split(' · ')[1]) : '') + '</span>').join('') + '</div>' +
        '<div class="hub-actions"><a class="hub-btn primary" href="' + raceUrl(last) + '">Full result</a>' + articleLinks(last) + '</div>');
    }
    const mine = myDriver && driverNames.includes(myDriver) ? (() => {
      const st = stable(s), i = st.drivers.findIndex(d => d.name === myDriver), d = st.drivers[i];
      const lr = DB.results.filter(r => r.driver === myDriver && r.round >= 1).sort((a, b) => b.season - a.season || b.round - a.round)[0];
      return '<div class="hub-mine"><strong>' + dLink(myDriver) + '</strong>' + (d ? '<span>P' + (i + 1) + ' in Season ' + s + ' · ' + d.points + ' pts · ' + d.wins + ' win' + (d.wins === 1 ? '' : 's') + '</span>' : '<span>No Season ' + s + ' starts yet</span>') +
        (lr ? '<span>Last race: ' + rLink(DB.races.find(r => r.season === lr.season && r.round === lr.round) || lr, esc(lr.event)) + ' · ' + (fin(lr) ? 'P' + lr.position : esc(lr.status)) + '</span>' : '') + '<a class="hub-btn small" href="' + driverUrl(myDriver) + '">My page</a><button class="hub-link-btn" data-forget>Change</button></div>';
    })() : '<form class="hub-pick" id="hubPick"><label for="hubPickSel">Your driver</label><select id="hubPickSel"><option value="">Choose…</option>' + driverNames.map(n => '<option value="' + esc(n) + '">' + esc(dn(n)) + '</option>').join('') + '</select><button class="hub-btn small">Save</button></form>';
    const latestArticles = DB.races.concat(upcomingRaces).filter(r => raceArticles[r.season + '-' + r.round]).sort((a, b) => b.season - a.season || b.round - a.round)
      .filter((r, i, a) => a.findIndex(x => x.season === r.season && x.round === r.round) === i).slice(0, 3);
    return '<div class="hub-grid two">' + nextCard + lastCard + '</div>' +
      card('My driver', mine) +
      '<div class="hub-grid two">' + card('Drivers · Season ' + s, standingsTable(s, 6, true), more('#standings/' + s, 'Full standings')) + card('Constructors · Season ' + s, teamsTable(s, 5), more('#standings/' + s, 'Full standings')) + '</div>' +
      '<div class="hub-grid two">' + card('Latest articles', '<ul class="hub-list">' + latestArticles.map(r => '<li><a href="' + raceUrl(r) + '">' + esc(articleRaceNames?.[r.season + '-' + r.round] || r.event) + '</a><span>' + articleLinks(r, true) + '</span></li>').join('') + '</ul>', more('#articles', 'All articles')) +
      card('Explore', '<div class="hub-tiles">' + [['#stakes/' + s, 'What\'s at stake'], ['#progress/' + s, 'Points progression'], ['#drivers', 'Drivers'], ['#teams', 'Teams'], ['#leaderboard', 'Records'], ['#rankings/' + s, 'Power rankings'], ['#practice', 'Practice'], [STUDIO + '/gallery', 'Helmets ↗']].map(([h, l]) => '<a href="' + h + '"' + (h.startsWith('http') ? ' target="_blank" rel="noopener"' : '') + '>' + l + '</a>').join('') + '</div>') + '</div>';
  }

  function races(s) {
    s = Number(s) || current;
    const list = roundsOf(s), up = upcomingRaces.filter(u => u.season === s && !list.some(r => r.round === u.round));
    const rows = list.slice().reverse().map(r => {
      const win = DB.results.find(x => x.season === s && x.round === r.round && x.position === 1 && fin(x));
      return '<tr><td class="pos">R' + r.round + '</td><td>' + rLink(r, esc(r.event)) + prov(r.provisional) + '<small class="hub-sub">' + ukDate(r.date) + '</small></td><td>' + (win ? dLink(win.driver) + '<small class="hub-sub"><i style="--c:' + colour(win.team) + '"></i>' + esc(normTeam(win.team)) + '</small>' : esc(r.winner)) + '</td><td>' + (r.pole ? dLink(r.pole) : '—') + '</td><td class="hub-art">' + articleLinks(r, true) + '</td></tr>';
    });
    const upRows = up.map(u => '<tr class="upcoming"><td class="pos">R' + u.round + '</td><td>' + esc(u.event) + '<small class="hub-sub">' + ukTime(u.start) + '</small></td><td colspan="2" class="muted">Upcoming · ' + countdown(u.start) + '</td><td class="hub-art">' + articleLinks(u, true) + '</td></tr>');
    const circuits = [...new Set(DB.races.map(r => r.event))].sort();
    return '<div class="hub-page-head"><h1>Races</h1>' + seasonChips('races', s) + '</div>' +
      card('Season ' + s + ' calendar and results', tbl('hub-races', ['Rd', 'Grand Prix', 'Winner', 'Pole', 'Articles'], [...upRows, ...rows])) +
      card('By circuit', '<div class="hub-chips wrap">' + circuits.map(c => '<a href="' + circuitUrl(c) + '">' + esc(c) + '</a>').join('') + '</div>');
  }

  function race(season, round) {
    const r = DB.races.find(x => x.season === season && x.round === round);
    if (!r) return null; // upcoming rounds keep the older page
    const rows = raceRows(r), list = roundsOf(season), idx = list.findIndex(x => x.round === round);
    const prev = list[idx - 1], next = list[idx + 1];
    const poleRow = rows.find(x => x.driver === r.pole);
    const awards = [['Winner', r.winner], ['Pole', r.pole, poleRow && poleRow.qlap ? lapTime(poleRow.qlap) : ''], ['Fastest lap', r.fastestLapDriver, r.fastestLap ? lapTime(r.fastestLap) : ''], ['Driver of the Day', r.dotd || r.gameDotd], ['Most overtakes', r.mostOvertakes]].filter(x => x[1]);
    const nameFor = n => { const hit = rows.find(x => x.driver === n || dn(x.driver) === n || x.driver.replace(/\d+$/, '') === n); return hit ? hit.driver : n; };
    const cls = rows.map(x => {
      const gain = fin(x) && Number.isFinite(x.grid) ? x.grid - x.position : null;
      return '<tr><td class="pos">' + (fin(x) ? x.position : esc(x.status)) + '</td><td>' + dLink(x.driver) + '</td><td>' + tLink(x.team, season) + '</td><td class="n">' + (x.grid ?? '—') + '</td><td class="n ' + (gain > 0 ? 'up' : gain < 0 ? 'down' : '') + '">' + (gain == null ? '' : gain > 0 ? '▲' + gain : gain < 0 ? '▼' + (-gain) : '–') + '</td><td class="n">' + lapTime(x.bestlap) + '</td><td class="n b">' + (x.points ?? 0) + '</td></tr>';
    });
    const quali = rows.filter(x => Number.isFinite(x.qual)).sort((a, b) => a.qual - b.qual);
    const best = quali.find(x => x.qlap)?.qlap;
    const qrows = quali.map(x => '<tr><td class="pos">' + x.qual + '</td><td>' + dLink(x.driver) + '</td><td>' + tLink(x.team, season) + '</td><td class="n">' + lapTime(x.qlap) + '</td><td class="n muted">' + (x.qlap && best && x.qlap !== best ? '+' + (x.qlap - best).toFixed(3) : '') + '</td></tr>');
    return '<div class="hub-page-head"><div class="hub-crumbs"><a href="#races/' + season + '">Season ' + season + '</a> · Round ' + round + '</div><h1>' + gp(r.event) + prov(r.provisional) + '</h1><p class="muted">' + ukDate(r.date) + (r.distance ? ' · ' + esc(r.distance) + ' race' : '') + ' · ' + r.entries + ' entries' + (r.provisional ? ' · Provisional result, subject to stewarding' : '') + '</p>' +
      '<div class="hub-actions">' + articleLinks(r) + '<a class="hub-btn" href="' + circuitUrl(r.event) + '">' + esc(r.event) + ' history</a><a class="hub-btn" href="#standings/' + season + '">Standings after this race</a></div></div>' +
      '<div class="hub-awards">' + awards.map(([k, v, t]) => { const n = nameFor(v); return '<div><small>' + k + '</small>' + (driverNames.includes(n) ? dLink(n) : esc(v)) + (t ? '<span>' + t + '</span>' : '') + '</div>'; }).join('') + '</div>' +
      card('Race classification', tbl('hub-class', ['Pos', 'Driver', 'Team', 'Grid', '+/−', 'Best lap', 'Pts'], cls)) +
      '<div class="hub-grid two">' + card('Qualifying', tbl('hub-quali', ['Pos', 'Driver', 'Team', 'Time', 'Gap'], qrows)) +
      card('Race data', '<div class="brad-slots">' + bradSlot('Replay moments', 'Every lead change, lap by lap.') + bradSlot('My Race cards', 'A shareable card for every driver.') + bradSlot('Lap times', 'Every lap, every driver.') + '</div>') + '</div>' +
      '<nav class="hub-prevnext">' + (prev ? '<a href="' + raceUrl(prev) + '">← R' + prev.round + ' ' + esc(prev.event) + '</a>' : '<span></span>') + (next ? '<a href="' + raceUrl(next) + '">R' + next.round + ' ' + esc(next.event) + ' →</a>' : '') + '</nav>';
  }


  function driver(name, s) {
    if (!driverNames.includes(name)) return null;
    const all = DB.results.filter(r => r.driver === name).sort((a, b) => b.season - a.season || b.round - a.round);
    const m = metrics(all.filter(x => x.round !== 0 || x.season === 12), DB.races.filter(x => x.round !== 0), name); // same totals as the full career page
    const mySeasons = [...new Set(all.map(r => r.season))].sort((a, b) => b - a);
    s = Number(s) || mySeasons[0];
    const st = stable(s), i = st.drivers.findIndex(d => d.name === name), sd = st.drivers[i];
    const team = sd?.team || normTeam(all[0]?.team);
    const seasonRows = all.filter(r => r.season === s && r.round >= 1).sort((a, b) => a.round - b.round);
    const res = seasonRows.map(r => { const race = DB.races.find(x => x.season === r.season && x.round === r.round) || r; const gain = fin(r) && Number.isFinite(r.grid) ? r.grid - r.position : null;
      return '<tr><td class="pos">R' + r.round + '</td><td>' + rLink(race, esc(r.event)) + prov(race.provisional) + '</td><td class="n">' + (r.qual ?? '—') + '</td><td class="n">' + (fin(r) ? 'P' + r.position : esc(r.status)) + '</td><td class="n ' + (gain > 0 ? 'up' : gain < 0 ? 'down' : '') + '">' + (gain == null ? '' : gain > 0 ? '▲' + gain : gain < 0 ? '▼' + (-gain) : '–') + '</td><td class="n b">' + (r.points ?? 0) + '</td></tr>'; });
    const career = mySeasons.map(y => { const t = stable(y), k = t.drivers.findIndex(d => d.name === name), d = t.drivers[k]; const rr = all.filter(r => r.season === y && r.round >= 1);
      return '<tr><td><a href="' + driverUrl(name) + '/' + y + '">Season ' + y + '</a></td><td>' + (d ? tLink(d.team, y) : '—') + '</td><td class="n">' + rr.length + '</td><td class="n">' + (d?.wins ?? 0) + '</td><td class="n">' + rr.filter(r => fin(r) && r.position <= 3).length + '</td><td class="n b">' + (d?.points ?? 0) + '</td><td class="n">' + (d ? 'P' + (k + 1) : '—') + '</td></tr>'; });
    const stat = (k, v) => '<div><small>' + k + '</small><b>' + v + '</b></div>';
    return '<div class="hub-page-head hub-driver-head" style="--c:' + colour(team) + '"><div class="hub-crumbs"><a href="#drivers">Drivers</a></div><h1>' + esc(dn(name)) + (num(name) != null ? ' <span class="hub-num-big">#' + num(name) + '</span>' : '') + '</h1>' +
      '<p class="muted">' + (team ? tLink(team, s) + ' · ' : '') + (sd ? 'P' + (i + 1) + ' in Season ' + s + ' · ' + sd.points + ' pts' + prov(sd.prov) : 'Season ' + s) + '</p>' +
      '<div class="hub-actions"><a class="hub-btn" href="#profile/' + encodeURIComponent(name) + '">Full career stats</a><a class="hub-btn" href="#achievements/' + encodeURIComponent(name) + '">Achievements</a>' + (team ? '<a class="hub-btn" href="' + teamUrl(team, s) + '">Team-mate battle</a>' : '') + '<a class="hub-btn" href="' + STUDIO + '/gallery" target="_blank" rel="noopener">Helmet ↗</a></div></div>' +
      '<div class="hub-statrow">' + stat('Starts', m.starts) + stat('Wins', m.wins) + stat('Podiums', m.podiums) + stat('Poles', m.poles) + stat('Driver of the Day', m.dotd) + stat('Career points', fmt(m.points)) + '</div>' +
      '<div class="hub-grid wide"><div>' + card('Season ' + s + ' results', (mySeasons.length > 1 ? chips(mySeasons.map(y => [driverUrl(name) + '/' + y, 'Season ' + y]), 'Season ' + s) : '') + tbl('hub-dres', ['Rd', 'Grand Prix', 'Qual', 'Finish', '+/−', 'Pts'], res)) + '</div>' +
      '<div>' + card('Career by season', tbl('hub-career', ['Season', 'Team', 'Starts', 'Wins', 'Podiums', 'Pts', 'Pos'], career)) +
      card('Race data', '<div class="brad-slots">' + bradSlot('My Race cards', 'A shareable card for every race.') + bradSlot('Lap times', 'Best laps and pace, race by race.') + '</div>') + '</div></div>';
  }

  function standings(s) {
    s = Number(s) || current;
    return '<div class="hub-page-head"><h1>Standings</h1>' + seasonChips('standings', s) + '<div class="hub-actions"><a class="hub-btn" href="#stakes/' + s + '">What\'s at stake</a><a class="hub-btn" href="#progress/' + s + '">Points progression</a><a class="hub-btn" href="#leaderboard">All-time records</a></div></div>' +
      '<div class="hub-grid wide">' + card('Drivers\' championship', standingsTable(s)) + card('Constructors\' championship', teamsTable(s)) + '</div>' +
      (DB.races.some(r => r.season === s && r.provisional) ? '<p class="muted small">P = includes provisional points, pending stewarding.</p>' : '');
  }

  function drivers(s) {
    s = Number(s) || current;
    const st = stable(s), inSeason = new Set(st.drivers.map(d => d.name));
    const others = driverNames.filter(n => !inSeason.has(n));
    return '<div class="hub-page-head"><h1>Drivers</h1>' + seasonChips('drivers', s) + '</div>' +
      '<div class="hub-people">' + st.drivers.map((d, i) => '<a href="' + driverUrl(d.name) + '" style="--c:' + colour(d.team) + '"><span class="hub-num">' + (num(d.name) ?? '') + '</span><strong>' + esc(dn(d.name)) + '</strong><small>' + esc(d.team) + ' · P' + (i + 1) + ' · ' + d.points + ' pts</small></a>').join('') + '</div>' +
      card('Every PFRL driver', '<div class="hub-chips wrap">' + others.map(n => '<a href="' + driverUrl(n) + '">' + esc(dn(n)) + '</a>').join('') + '</div>');
  }

  function teams(s) {
    s = Number(s) || current;
    const st = stable(s);
    return '<div class="hub-page-head"><h1>Teams</h1>' + seasonChips('teams', s) + '</div>' +
      '<div class="hub-people teams">' + st.teams.map((t, i) => '<a href="' + teamUrl(t.name, s) + '" style="--c:' + colour(t.name) + '"><span class="hub-num">P' + (i + 1) + '</span><strong>' + esc(t.name) + '</strong><small>' + t.points + ' pts · ' + [...t.drivers].map(dn).map(esc).join(', ') + '</small></a>').join('') + '</div>';
  }

  function articlesPage() {
    const keys = Object.keys(raceArticles).map(k => k.split('-').map(Number)).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const bySeason = {};
    for (const [s, r] of keys) (bySeason[s] ||= []).push(r);
    return '<div class="hub-page-head"><h1>Articles</h1><p class="muted">Every PFRL Paddock preview and review.</p></div>' +
      Object.keys(bySeason).sort((a, b) => b - a).map(s => card('Season ' + s, '<ul class="hub-list">' + bySeason[s].map(r => {
        const race = DB.races.find(x => x.season == s && x.round === r) || upcomingRaces.find(x => x.season == s && x.round === r) || { season: Number(s), round: r, event: articleRaceNames?.[s + '-' + r] || 'Round ' + r };
        return '<li><a href="' + raceUrl(race) + '">R' + r + ' · ' + esc(race.event) + '</a><span>' + articleLinks(race, true) + '</span></li>';
      }).join('') + '</ul>')).join('');
  }

  // ---------- routing ----------
  const coreRoute = archiveRoute;
  archiveRoute = function () {
    const h = decodeURIComponent(location.hash.slice(1)), p = h.split('/');
    if (h === '' || h === 'home' || h === 'mypaddock') return home();
    if (p[0] === 'races' || h === 'section/race') return races(p[1]);
    if (p[0] === 'standings' || h === 'section/championship') return standings(p[1]);
    if (p[0] === 'drivers') return drivers(p[1]);
    if (p[0] === 'teams') return teams(p[1]);
    if (h === 'articles') return articlesPage();
    if (p[0] === 'driver' && (p.length === 2 || p.length === 3)) { const out = driver(p[1], p[2]); if (out) return out; }
    if (p[0] === 'profile' && p.length === 2) { const save = location.hash; history.replaceState(null, '', location.pathname + location.search + '#driver/' + encodeURIComponent(p[1])); const out = coreRoute(); history.replaceState(null, '', location.pathname + location.search + save); return out; }
    if (p[0] === 'race' && p.length === 3) { const out = race(Number(p[1]), Number(p[2])); if (out) return out; }
    return coreRoute();
  };

  // ---------- one header and menu on every page ----------
  const MENU = [['#home', 'Home', /^(#|#home|#mypaddock)?$/], ['#races', 'Races', /^#(races|race|section\/race|circuit)\b/], ['#standings', 'Standings', /^#(standings|section\/championship|stakes|progress)\b/], ['#drivers', 'Drivers', /^#(drivers|driver|profile|metric|achievements|teammate|rivalry)\b/], ['#teams', 'Teams', /^#(teams|team)\b/], ['#articles', 'Articles', /^#articles/], ['#explore', 'More', /^#(explore|practice|leaderboard|rankings|overtaking|paddock)\b/]];
  function shell() {
    if (document.getElementById('hubTop')) return;
    document.body.classList.add('hub');
    const top = document.createElement('header'); top.id = 'hubTop'; top.className = 'hub-top';
    top.innerHTML = '<a class="hub-logo" href="#home" aria-label="PFRL home"><img src="assets/pfrl-logo.png" alt="PFRL"></a><nav aria-label="Main">' + MENU.map(([h, l]) => '<a href="' + h + '">' + l + '</a>').join('') + '<a href="' + STUDIO + '/gallery" target="_blank" rel="noopener">Helmets ↗</a></nav>';
    document.querySelector('main').prepend(top);
  }
  function markMenu() {
    const h = location.hash;
    document.querySelectorAll('#hubTop nav a').forEach(a => { const m = MENU.find(x => x[0] === a.getAttribute('href')); if (m && m[2].test(h)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }
  const coreRender = render;
  render = function () {
    shell();
    const out = coreRender.apply(this, arguments);
    const section = document.getElementById('content');
    const isHub = /^#?(home|mypaddock|races|race\/|standings|section\/(race|championship)|drivers|teams|articles)?/.test(location.hash) && (/^#(home|mypaddock|races|standings|drivers|teams|articles|section\/(race|championship))/.test(location.hash) || location.hash === '' || location.hash === '#' || (/^#race\/\d+\/\d+$/.test(location.hash) && section.querySelector('.hub-awards')) || !!section.querySelector('.hub-driver-head'));
    document.body.classList.toggle('hub-page', !!isHub);
    if (isHub) section.querySelector('.provisional-notice')?.remove();
    markMenu();
    const pick = section.querySelector('#hubPick');
    pick?.addEventListener('submit', e => { e.preventDefault(); const v = pick.querySelector('select').value; if (!v) return; try { localStorage.setItem(myDriverKey, v); } catch { } render(); });
    section.querySelector('[data-forget]')?.addEventListener('click', () => { try { localStorage.removeItem(myDriverKey); } catch { } render(); });
    return out;
  };
  if (!location.hash || location.hash === '#') history.replaceState(null, '', location.pathname + location.search + '#home');
  render();
})();
