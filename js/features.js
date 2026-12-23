// Championship pages built on the core site (js/app.js):
//   #stakes/<season>    What's at stake at the next race (title permutations, battles)
//   #progress/<season>  Points progression chart, drivers and constructors
//   #team/<team>/<season>  Team page: driver contributions, head-to-head, points by round
(function () {
  const POINTS = [26, 21, 17, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  const MAX = POINTS[0], MAX_TEAM = POINTS[0] + POINTS[1];
  // Approved PFRL team colours (Mark, 7 Dec 2026). Keep in step with careerTeams in js/app.js and PFRL/TEAM-COLOURS.md.
  const TEAM_COLOURS = { 'Cadillac': '#e6e9ee', 'Mercedes': '#27f4d2', 'Racing Bulls': '#6692ff', 'Ferrari': '#cf0d2d', 'Williams': '#1f95ff', 'Red Bull': '#3256e8', 'Alpine': '#28d0ff', 'Aston Martin': '#1c8a55', 'Audi': '#ff2d00', 'McLaren': '#ffb81c', 'Haas': '#b2a8a0', 'Kick Sauber': '#c6f53c', 'Sauber': '#c6f53c', 'Reserve': '#b2a8a0' };
  const teamColour = t => TEAM_COLOURS[t] || '#b2a8a0';
  const dn = n => (window.displayName ? displayName(n) : n);
  const classified = r => r.status === 'Finished' && Number.isFinite(r.position);
  const latestSeason = () => Math.max(...DB.races.map(r => r.season));
  const seasonRows = (season, through = 99) => DB.results.filter(r => r.season === season && r.round >= 1 && r.round <= through);
  const lastRound = season => Math.max(0, ...DB.races.filter(r => r.season === season && r.round >= 1).map(r => r.round));
  const seasonLength = season => Math.max(lastRound(season), ...upcomingRaces.filter(u => u.season === season).map(u => u.round));
  const cb = (a, b) => { for (let p = 1; p <= 30; p++) { const x = (b.finishes[p] || 0) - (a.finishes[p] || 0); if (x) return x; } return 0; };

  function table(season, through) {
    const rows = seasonRows(season, through), D = new Map(), T = new Map();
    const get = (m, k) => m.get(k) || (m.set(k, { name: k, points: 0, wins: 0, starts: 0, finishes: {}, prov: false, drivers: new Set(), team: '' }), m.get(k));
    for (const r of rows.slice().sort((a, b) => a.round - b.round)) {
      const d = get(D, r.driver), team = normTeam(r.team);
      d.points += Number(r.points) || 0; d.starts++; d.team = team;
      if (classified(r)) { d.finishes[r.position] = (d.finishes[r.position] || 0) + 1; if (r.position === 1) d.wins++; }
      if (r.pointsProvisional && r.points) d.prov = true;
      if (r.constructorEligible !== false) {
        const t = get(T, team); t.points += Number(r.points) || 0; t.starts++; t.drivers.add(r.driver);
        if (classified(r)) { t.finishes[r.position] = (t.finishes[r.position] || 0) + 1; if (r.position === 1) t.wins++; }
        if (r.pointsProvisional && r.points) t.prov = true;
      }
    }
    for (const a of DB.championshipAdjustments || []) {
      if (a.season !== season || a.round > through) continue;
      if (D.has(a.driver)) D.get(a.driver).points += a.points;
      if (T.has(normTeam(a.team))) T.get(normTeam(a.team)).points += a.points;
    }
    const order = (a, b) => b.points - a.points || cb(a, b) || a.name.localeCompare(b.name);
    // reserves (Mark, 11 Dec 2026): a driver whose every drive that season was a reserve drive shows as Reserve, not a team;
    // a driver marked 'reserve' in data/drivers.js (Mark: Phwew, 11 Dec 2026) also shows as Reserve; their points still count for their team
    // reserves on 0 points who have left the league ('left' in data/drivers.js) don't appear in the standings
    const reg = (typeof DRIVERS !== 'undefined' && DRIVERS.drivers) || {};
    for (const d of D.values()) d.reserve = Number(season) >= (reg[d.name]?.reserveFrom ?? Infinity) || rows.filter(r => r.driver === d.name).every(r => r.constructorEligible === false);
    // left PFRL (Mark, 16 Dec 2026: Insejnikk "should now just be like left"): in the latest season a driver marked 'left'
    // shows as Left PFRL instead of a team or Reserve; their points still count, for them and for their team
    const latestSeason = Math.max(...DB.races.map(r => r.season));
    for (const d of D.values()) d.leftPfrl = !!reg[d.name]?.left && Number(season) === latestSeason;
    const shown = [...D.values()].filter(d => !(d.reserve && d.points === 0 && reg[d.name]?.left));
    return { drivers: shown.sort(order), teams: [...T.values()].sort(order), rows };
  }

  const head = (label, title, intro) => '<div class="archive-heading"><button class="archive-back" data-back>← Standings</button></div><div class="archive-hero"><div class="sectionlabel">' + esc(label) + '</div><h2>' + esc(title) + '</h2>' + (intro ? '<p>' + intro + '</p>' : '') + '</div>';
  const links = season => '<div class="archive-links champ-links"><a href="#stakes/' + season + '">What\'s at stake →</a><a href="#progress/' + season + '">Points progression →</a><a href="#section/championship">Standings →</a></div>';
  const provNote = season => {
    const p = DB.races.filter(r => r.season === season && r.provisional).map(r => 'Round ' + r.round + ' ' + r.event);
    return p.length ? '<p class="muted">Includes provisional results (' + esc(p.join(', ')) + '). Figures may change when confirmed.</p>' : '';
  };

  // ---------- What's at stake ----------
  function rangeText(list) {
    if (!list.length) return 'Cannot stop it';
    const lab = i => (i < POINTS.length ? 'P' + (i + 1) : 'No score');
    const out = []; let s = list[0], e = list[0];
    for (const x of list.slice(1)) { if (x === e + 1) { e = x; continue; } out.push([s, e]); s = e = x; }
    out.push([s, e]);
    return out.map(([a, b]) => (a === b ? lab(a) : lab(a) + '–' + lab(b))).join(', ');
  }
  function stakesPage(season) {
    season = Number(season) || latestSeason();
    const last = lastRound(season), total = seasonLength(season), left = total - last;
    const st = table(season, last);
    const next = upcomingRaces.filter(u => u.season === season && u.round > last).sort((a, b) => a.round - b.round)[0];
    let html = head('Season ' + season + ' · Championship', next ? 'What\'s at stake in ' + next.event : 'Championship decided', next ? 'Round ' + next.round + ' of ' + total + ' · ' + new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(next.start)) + ' UK · ' + left * MAX + ' points still available per driver.' : '') + links(season);
    if (!left || !st.drivers.length) return html + '<div class="panel"><p>All rounds are complete.</p></div>';
    const after = left - 1;
    const L = st.drivers[0];
    const rivals = st.drivers.filter((d, i) => i > 0 && L.points - d.points <= left * MAX);
    html += '<div class="panel"><h2>Drivers\' championship</h2>' + provNote(season);
    if (!rivals.length) html += '<p><strong>' + esc(dn(L.name)) + ' is champion.</strong></p>';
    else if (after === 0) html += '<p>The title is decided at this race. ' + esc(dn(L.name)) + ' (' + L.points + ') is still in contention with ' + rivals.map(r => esc(dn(r.name)) + ' (' + r.points + ')').join(', ') + '. A tie is settled on countback.</p>';
    else {
      const clinched = (gap, lw, rw) => gap > after * MAX || (gap === after * MAX && lw > rw + after);
      const rowsHtml = [], open = [];
      for (let l = 0; l <= POINTS.length; l++) {
        const lp = l < POINTS.length ? POINTS[l] : 0;
        const cells = rivals.map(r => {
          const o = [];
          for (let x = 0; x < POINTS.length; x++) {
            if (x === l) continue;
            if (!clinched(L.points + lp - r.points - POINTS[x], L.wins + (l === 0 ? 1 : 0), r.wins + (x === 0 ? 1 : 0))) o.push(x);
          }
          return o;
        });
        open.push(cells);
        rowsHtml.push(['<strong>' + (l < POINTS.length ? 'P' + (l + 1) : 'No score') + '</strong>', ...cells.map(c => rangeText(c))]);
      }
      const settles = open.map((c, i) => (c.every(x => !x.length) ? (i < POINTS.length ? 'P' + (i + 1) : 'no score') : null)).filter(Boolean);
      const need = r => L.points - r.points - after * MAX + (L.wins > r.wins + left ? 1 : 0);
      html += '<p class="stakes-lead"><strong>' + (settles.length ? (settles[0] === 'P1' ? 'A win in ' + esc(next.event) + ' makes ' + esc(dn(L.name)) + ' champion.' : esc(dn(L.name)) + ' is champion with ' + settles.join(' or ') + '.') : esc(dn(L.name)) + ' cannot clinch the title at this race.') + '</strong> ' + rivals.map(r => esc(dn(r.name)) + ' must outscore ' + esc(dn(L.name)) + ' by ' + Math.max(1, need(r)) + ' point' + (need(r) === 1 ? '' : 's') + ' or more to take it to the next round.').join(' ') + '</p>';
      html += '<p class="muted">Read across from ' + esc(dn(L.name)) + '\'s finishing position: the title stays open if a rival finishes in the range shown.</p>';
      html += archiveTable([dn(L.name) + ' finishes', ...rivals.map(r => 'Open if ' + dn(r.name) + ' finishes')], rowsHtml);
    }
    html += '</div>';
    // Constructors
    const T = st.teams, tl = T[0], tAlive = T.filter((t, i) => i > 0 && tl.points - t.points <= left * MAX_TEAM);
    html += '<div class="panel"><h2>Constructors\' championship</h2>';
    if (!tAlive.length) html += '<p><strong>' + esc(tl.name) + ' are champions.</strong></p>';
    else {
      const lines = [];
      const needT = after * MAX_TEAM;
      if (after > 0) for (const t of [tl, ...tAlive]) {
        const req = Math.max(...[tl, ...tAlive].filter(x => x !== t).map(x => needT - (t.points - x.points) + 1));
        const rival = [tl, ...tAlive].filter(x => x !== t).sort((a, b) => b.points - a.points)[0];
        lines.push(req > MAX_TEAM ? esc(t.name) + ' cannot clinch at this race.' : '<strong>' + esc(t.name) + '</strong> clinch at this race only by outscoring ' + esc(rival.name) + ' by ' + req + ' or more (at best a 1-2 with ' + esc(rival.name) + ' scoring ' + (MAX_TEAM - req) + ' or fewer).');
      }
      for (const t of tAlive) {
        const must = tl.points - t.points - needT;
        lines.push(esc(t.name) + ' (−' + (tl.points - t.points) + ') ' + (after === 0 ? 'need to finish ahead of ' + esc(tl.name) + ' on the night by ' + (tl.points - t.points) + ' or more.' : must > 0 ? 'stay in contention only by outscoring ' + esc(tl.name) + ' by ' + must + ' or more.' : 'stay in contention whatever happens.'));
      }
      html += '<ul class="stakes-list">' + lines.map(l => '<li>' + l + '</li>').join('') + '</ul>';
    }
    html += '</div>';
    // Battles
    const battles = [];
    const chain = (list, gap, kind) => {
      let g = [list[0]];
      const flush = () => { if (g.length > 1) battles.push(kind + ' · ' + g.map(x => esc(kind === 'Drivers' ? dn(x.name) : x.name) + ' ' + x.points).join(', ') + ' <span class="muted">(' + (g[0].points - g[g.length - 1].points) + ' pts)</span>'); };
      for (let i = 1; i < list.length; i++) { if (list[i - 1].points - list[i].points <= gap) g.push(list[i]); else { flush(); g = [list[i]]; } }
      flush();
    };
    chain(st.drivers.filter(d => d.points > 0), 4, 'Drivers');
    chain(T, 10, 'Constructors');
    html += '<div class="panel"><h2>Close battles</h2><p class="muted">Drivers within 4 points of the car ahead; constructors within 10.</p><ul class="stakes-list">' + battles.map(b => '<li>' + b + '</li>').join('') + '</ul></div>';
    return html;
  }

  // ---------- Points progression ----------
  function progressPage(season, mode) {
    season = Number(season) || latestSeason();
    mode = mode === 'teams' ? 'teams' : 'drivers';
    const last = lastRound(season);
    const rounds = DB.races.filter(r => r.season === season && r.round >= 1).sort((a, b) => a.round - b.round);
    const final = table(season, last);
    // every driver and team is in the chart; drivers outside the top eight show with "Show everyone" (Mark, 10 Dec: "this doesn't show everyone")
    const list = mode === 'teams' ? final.teams : final.drivers, TOP = mode === 'teams' ? list.length : 8;
    const seenTeam = new Set();
    const series = list.map((x, i) => { const team = mode === 'teams' ? x.name : x.team; const dashed = mode === 'drivers' && (seenTeam.has(team) || team === 'Reserve'); seenTeam.add(team); return { name: x.name, team, reserve: !!x.reserve, label: mode === 'teams' ? x.name : dn(x.name), color: teamColour(team), dashed, extra: i >= TOP, values: rounds.map(r => { const t = table(season, r.round); const e = (mode === 'teams' ? t.teams : t.drivers).find(y => y.name === x.name); return e ? e.points : 0; }) }; });
    const narrow = window.innerWidth < 600;
    const W = narrow ? 400 : 900, H = narrow ? 300 : 420, m = { l: narrow ? 34 : 48, r: narrow ? 10 : 150, t: 16, b: narrow ? 30 : 40 };
    // rounds still to run: a dotted line to the most each driver or team can still reach (Mark, 11 Dec 2026)
    const extra = Math.max(0, seasonLength(season) - (rounds.length ? rounds[rounds.length - 1].round : 0)), perRound = mode === 'teams' ? 47 : 26;
    const maxY = Math.max(10, ...series.flatMap(s => s.values), ...series.filter(s => !s.extra).map(s => s.values[s.values.length - 1] + perRound * extra));
    const step = maxY > 200 ? 50 : maxY > 80 ? 25 : 10;
    const top = Math.ceil(maxY / step) * step;
    const x = i => m.l + (rounds.length + extra > 1 ? (i * (W - m.l - m.r)) / (rounds.length - 1 + extra) : 0);
    const y = v => m.t + (H - m.t - m.b) * (1 - v / top);
    let svg = '<svg class="prog-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Cumulative points by round, ' + (mode === 'teams' ? 'top constructors' : 'top drivers') + '">';
    for (let v = 0; v <= top; v += step) svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="prog-grid"/><text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" class="prog-axis" text-anchor="end">' + v + '</text>';
    rounds.forEach((r, i) => { if (narrow && i % 2 && i !== rounds.length - 1) return; svg += '<text x="' + x(i) + '" y="' + (H - m.b + 18) + '" class="prog-axis" text-anchor="middle">R' + r.round + '</text>'; });
    for (let k = 1; k <= extra; k++) { const rn = rounds.length ? rounds[rounds.length - 1].round + k : k; svg += '<line x1="' + x(rounds.length - 1 + k) + '" x2="' + x(rounds.length - 1 + k) + '" y1="' + m.t + '" y2="' + (H - m.b) + '" class="prog-grid" stroke-dasharray="3 4"/><text x="' + x(rounds.length - 1 + k) + '" y="' + (H - m.b + 18) + '" class="prog-axis prog-future" text-anchor="middle">R' + rn + '</text>'; }
    series.forEach((s, k) => { s.k = k; });
    for (const s of series.slice().reverse()) {
      const d = s.values.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
      svg += '<g class="prog-s' + (s.extra ? ' prog-extra' : '') + '" data-i="' + s.k + '">';
      svg += '<path d="' + d + '" fill="none" stroke="#181a1f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + (s.dashed ? ' stroke-dasharray="7 5"' : '') + '/>';
      if (extra) { const v0 = s.values[s.values.length - 1], i0 = s.values.length - 1, vmax = v0 + perRound * extra; svg += '<path class="prog-max" d="M' + x(i0).toFixed(1) + ' ' + y(v0).toFixed(1) + ' L' + x(i0 + extra).toFixed(1) + ' ' + y(vmax).toFixed(1) + '" fill="none" stroke="' + s.color + '" stroke-width="1.5" stroke-dasharray="2 4" opacity=".7"/><circle cx="' + x(i0 + extra).toFixed(1) + '" cy="' + y(vmax).toFixed(1) + '" r="3.5" fill="#181a1f" stroke="' + s.color + '" stroke-width="1.5"><title>' + esc(s.label) + ': ' + vmax + ' at most</title></circle>'; }
      s.values.forEach((v, i) => { svg += s.dashed ? '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3" fill="#181a1f" stroke="' + s.color + '" stroke-width="1.5"/>' : '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3" fill="' + s.color + '" stroke="#181a1f" stroke-width="2"/>'; });
      svg += '</g>';
    }
    // direct labels at line ends, nudged apart
    const labels = (set, gapPx, cls) => { const ends = set.map(s => ({ s, y: y(s.values[s.values.length - 1]) })).sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < gapPx) ends[i].y = ends[i - 1].y + gapPx;
      // keep every label inside the chart: pull the bottom ones up, then keep the top ones below the top edge
      for (let i = ends.length - 1; i >= 0; i--) { const lim = i === ends.length - 1 ? H - m.b : ends[i + 1].y - gapPx; if (ends[i].y > lim) ends[i].y = lim; }
      for (let i = 0; i < ends.length; i++) { const lim = i === 0 ? m.t + 4 : ends[i - 1].y + gapPx; if (ends[i].y < lim) ends[i].y = lim; }
      return '<g class="' + cls + '">' + ends.map(e => '<text x="' + (W - m.r + 10) + '" y="' + (e.y + 4) + '" class="prog-label" data-i="' + e.s.k + '"><tspan fill="' + e.s.color + '">●</tspan> ' + esc(e.s.label) + ' ' + e.s.values[e.s.values.length - 1] + '</text>').join('') + '</g>'; };
    const hasExtra = series.some(s => s.extra);
    if (!narrow) svg += labels(series.filter(s => !s.extra), 15, 'prog-labels-top') + (hasExtra ? labels(series, Math.min(15, (H - m.t - m.b - 4) / series.length), 'prog-labels-all') : '');
    svg += '<line class="prog-cross" x1="0" x2="0" y1="' + m.t + '" y2="' + (H - m.b) + '" style="display:none"/><rect class="prog-hit" x="' + m.l + '" y="' + m.t + '" width="' + (W - m.l - m.r) + '" height="' + (H - m.t - m.b) + '" fill="transparent"/></svg>';
    const toggle = '<div class="archive-links prog-toggle"><a href="#progress/' + season + '"' + (mode === 'drivers' ? ' aria-current="page"' : '') + '>Drivers</a><a href="#progress/' + season + '/teams"' + (mode === 'teams' ? ' aria-current="page"' : '') + '>Constructors</a>' + (mode === 'drivers' && hasExtra ? '<span class="prog-views" role="group" aria-label="Which drivers">' +
      // more ways to look at it (Mark, 11 Dec 2026): top 3, top 8, everyone, head-to-head, one team
      [['top3', 'Top 3'], ['top8', 'Top 8'], ['all', 'Everyone (' + series.length + ')'], ['pick', 'Choose drivers'], ['team', 'By team']].map(([k, t]) => '<button type="button" class="prog-view" data-view="' + k + '" aria-pressed="' + (k === 'top8') + '">' + t + '</button>').join('') +
      '<span class="prog-pick prog-pick-pick" hidden>' + series.map((x, i) => '<button type="button" class="prog-chip" data-chip="' + i + '" aria-pressed="' + (i < 2) + '"><i style="background:' + x.color + '"></i>' + esc(x.label) + '</button>').join('') + '</span>' +
      '<span class="prog-pick prog-pick-team" hidden><select class="prog-t">' + [...new Set(series.map(x => x.reserve ? 'Reserve' : x.team))].map(t => '<option>' + esc(t) + '</option>').join('') + '</select></span></span>' : '') + '</div>';
    // the driver buttons above the chart show each colour, so the legend is only for constructors (Mark, 11 Dec 2026)
    const legend = mode === 'drivers' && hasExtra ? '' : '<div class="prog-legend">' + series.map(s => '<span data-i="' + s.k + '"' + (s.extra ? ' class="prog-extra"' : '') + ' role="button" tabindex="0" title="Pick out this line"><i style="' + (s.dashed ? 'background:transparent;border-top:2px dashed ' + s.color + ';height:0;align-self:center' : 'background:' + s.color) + '"></i>' + esc(s.label) + '</span>').join('') + '</div>';
    const tbl = '<details class="prog-table"><summary>Show as a table</summary>' + archiveTable([mode === 'teams' ? 'Team' : 'Driver', ...rounds.map(r => 'R' + r.round)], series.map(s => [esc(s.label), ...s.values])) + '</details>';
    const data = JSON.stringify({ rounds: rounds.map(r => 'R' + r.round + ' ' + r.event), series: series.map(s => ({ label: s.label, color: s.color, values: s.values, extra: !!s.extra, team: s.reserve ? 'Reserve' : s.team })), x: rounds.map((r, i) => x(i)), W });
    return head('Season ' + season + ' · Championship', 'Points progression', 'Cumulative ' + (mode === 'teams' ? 'constructor' : 'driver') + ' points after each round' + (hasExtra ? ', top eight to start: "Show everyone" adds the rest' : '') + '. Tap a name to pick out its line; hover or tap the chart for each round.') + links(season)
      + '<div class="panel">' + toggle + provNote(season) + '<div class="prog-wrap" data-prog=\'' + data.replace(/'/g, '&#39;') + '\'>' + svg + '<div class="prog-tip" hidden></div></div>' + legend + tbl + '</div>';
  }
  function bindProgress(section) {
    const wrap = section.querySelector('.prog-wrap'); if (!wrap) return;
    const data = JSON.parse(wrap.dataset.prog), svg = wrap.querySelector('svg'), tip = wrap.querySelector('.prog-tip'), cross = svg.querySelector('.prog-cross'), box = wrap.parentElement;
    // "Show everyone" and pick out one line (Mark, 10 Dec)
    const btn = box.querySelector('.prog-all');
    if (btn) btn.addEventListener('click', () => { const on = box.classList.toggle('prog-show-all'); btn.setAttribute('aria-pressed', on); btn.textContent = on ? 'Top eight only' : 'Show everyone (' + data.series.length + ')'; if (!on) pick(null); });
    // views: top 3, top 8, everyone, head-to-head, one team (Mark, 11 Dec 2026)
    const views = box.querySelectorAll('.prog-view');
    svg.querySelectorAll('.prog-labels-all .prog-label').forEach(l => l.dataset.y0 = l.getAttribute('y'));
    const applyView = v => {
      views.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
      box.querySelectorAll('.prog-pick').forEach(p => { p.hidden = !p.classList.contains('prog-pick-' + v); });
      const n = data.series.length, chosen = [...box.querySelectorAll('.prog-chip[aria-pressed="true"]')].map(c => +c.dataset.chip), T = box.querySelector('.prog-t')?.value;
      const keep = new Set(v === 'top3' ? [0, 1, 2] : v === 'top8' ? [...Array(Math.min(8, n)).keys()] : v === 'pick' ? chosen : v === 'team' ? data.series.map((x, i) => x.team === T ? i : -1).filter(i => i >= 0) : [...Array(n).keys()]);
      box.classList.toggle('prog-show-all', v !== 'top8'); box.classList.toggle('prog-custom', v !== 'top8' && v !== 'all');
      box.querySelectorAll('[data-i]').forEach(el => el.classList.toggle('prog-off', !keep.has(+el.dataset.i)));
      // put each shown name level with the end of its own line, nudged apart only if they would overlap
      const shown = [...svg.querySelectorAll('.prog-labels-all .prog-label')].filter(l => keep.has(+l.dataset.i)).map(l => { const g = svg.querySelector('g.prog-s[data-i="' + l.dataset.i + '"]'), c = g && [...g.querySelectorAll('circle')].pop(); return { l, y: c ? +c.getAttribute('cy') : 0 }; }).sort((a, b) => a.y - b.y);
      const gap = v === 'all' ? 0 : 15; if (gap) for (let k = 0; k < shown.length; k++) { if (k && shown[k].y - shown[k - 1].y < gap) shown[k].y = shown[k - 1].y + gap; shown[k].l.setAttribute('y', shown[k].y + 4); }
      if (v === 'all') svg.querySelectorAll('.prog-labels-all .prog-label').forEach(l => l.setAttribute('y', l.dataset.y0));
      pick(null); box.dataset.view = v;
    };
    views.forEach(b => b.addEventListener('click', () => applyView(b.dataset.view)));
    // choose any drivers you like (Mark, 11 Dec 2026)
    box.querySelectorAll('.prog-chip').forEach(c => c.addEventListener('click', () => { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); applyView('pick'); }));
    box.querySelectorAll('.prog-pick select').forEach(sel => sel.addEventListener('change', () => applyView(box.dataset.view || 'top8')));
    let picked = null;
    const pick = i => { picked = picked === i ? null : i; box.classList.toggle('prog-picking', picked !== null);
      box.querySelectorAll('[data-i]').forEach(el => el.classList.toggle('prog-on', String(picked) === el.dataset.i)); };
    box.querySelectorAll('.prog-legend [data-i]').forEach(el => { el.addEventListener('click', () => pick(el.dataset.i)); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(el.dataset.i); } }); });
    const show = evt => {
      const pt = svg.createSVGPoint(); const e = evt.touches ? evt.touches[0] : evt; pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      let i = 0; data.x.forEach((xv, k) => { if (Math.abs(xv - p.x) < Math.abs(data.x[i] - p.x)) i = k; });
      cross.setAttribute('x1', data.x[i]); cross.setAttribute('x2', data.x[i]); cross.style.display = '';
      const all = box.classList.contains('prog-show-all'); const off = new Set([...box.querySelectorAll('[data-i].prog-off')].map(el => +el.dataset.i)); /* only the drivers on the chart (Top 3 shows 3) */ const rows = data.series.map((s, k) => ({ ...s, k, v: s.values[i] })).filter(s => (all || !s.extra) && !off.has(s.k)).sort((a, b) => b.v - a.v);
      tip.innerHTML = '<strong>' + esc(data.rounds[i]) + '</strong>' + rows.map(r => '<div><i style="background:' + r.color + '"></i>' + esc(r.label) + '<b>' + r.v + '</b></div>').join('');
      tip.hidden = false;
      const left = (data.x[i] / data.W) * wrap.clientWidth;
      tip.style.left = Math.min(Math.max(left + 12, 0), wrap.clientWidth - tip.offsetWidth) + 'px';
    };
    const hit = svg.querySelector('.prog-hit');
    // on a phone the box follows your finger and goes away when you let go or scroll (Mark, 12 Dec 2026: "always in the way")
    let gone = 0; const hide = () => { clearTimeout(gone); tip.hidden = true; cross.style.display = 'none'; };
    let touched = 0; hit.addEventListener('mousemove', e => { if (Date.now() - touched > 800) show(e); }); hit.addEventListener('mouseleave', () => { if (Date.now() - touched > 1500) hide(); });
    hit.addEventListener('touchstart', e => { touched = Date.now(); clearTimeout(gone); show(e); }, { passive: true });
    hit.addEventListener('touchmove', show, { passive: true });
    const phone = matchMedia('(max-width: 640px)'); /* on a phone the box sits under the chart, so it can stay */
    hit.addEventListener('touchend', () => { touched = Date.now(); clearTimeout(gone); if (!phone.matches) gone = setTimeout(hide, 1500); }, { passive: true });
    addEventListener('scroll', () => { if (!phone.matches) hide(); }, { passive: true });
  }

  // ---------- Team page ----------
  function teamPage(team, season) {
    season = Number(season) || latestSeason();
    const st = table(season, lastRound(season));
    const t = st.teams.find(x => x.name === team);
    if (!t) { // before a season's first race: the line-up from the roster, and the team's last season (23 Dec 2026)
      const key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''), reg = (typeof DRIVERS !== 'undefined' && DRIVERS.drivers) || {};
      const R = (typeof currentRoster !== 'undefined' ? currentRoster : []).filter(e => e.team && key(e.team) === key(team));
      const prev = [season - 1, season - 2].find(y => table(y, lastRound(y)).teams.some(x => x.name === team));
      const who = e => { const k = Object.keys(reg).find(n => key(n) === key(e.name) || key(n) === key(e.id)); const shown = k ? (reg[k].display || k) : e.name; return k ? '<a href="#driver/' + encodeURIComponent(k) + '">' + esc(shown) + '</a>' : esc(shown); };
      return head('Team', team, '') + '<div class="panel">' + (R.length ? '<h3>Season ' + season + ' line-up</h3><p>' + R.map(e => (e.number != null ? '#' + e.number + ' ' : '') + who(e)).join(' · ') + '</p>' : '') +
        '<p class="muted">No Season ' + season + ' results yet' + (R.length ? ': the season starts with Round 1.' : '.') + '</p>' + (prev ? '<p><a href="#team/' + encodeURIComponent(team) + '/' + prev + '">' + esc(team) + ' in Season ' + prev + ' →</a></p>' : '') + '</div>'; }
    const pos = st.teams.indexOf(t) + 1;
    const rows = st.rows.filter(r => normTeam(r.team) === team && r.constructorEligible !== false);
    const drivers = [...t.drivers].map(n => {
      const rs = rows.filter(r => r.driver === n), pts = rs.reduce((s, r) => s + (Number(r.points) || 0), 0);
      const best = Math.min(99, ...rs.filter(classified).map(r => r.position));
      return { n, rs, pts, best };
    }).sort((a, b) => b.pts - a.pts || b.rs.length - a.rs.length);
    const adj = (DB.championshipAdjustments || []).filter(a => a.season === season && normTeam(a.team) === team);
    const ahead = st.teams[pos - 2], behind = st.teams[pos];
    let html = head('Season ' + season + ' · Constructor', team, 'P' + pos + ' in the constructors\' championship on ' + t.points + ' points' + (ahead ? ', ' + (ahead.points - t.points) + ' behind ' + esc(ahead.name) : '') + (behind ? ', ' + (t.points - behind.points) + ' ahead of ' + esc(behind.name) : '') + '.') + links(season);
    html += '<div class="panel"><h2>Driver contributions</h2>' + provNote(season) + archiveTable(['Driver', 'Points', 'Share', 'Starts', 'Best finish'], drivers.map(d => [navLink(driverUrl(d.n), d.n), d.pts, t.points ? Math.round((100 * d.pts) / t.points) + '%' : '-', d.rs.length, d.best < 99 ? 'P' + d.best : '-']))
      + (adj.length ? '<p class="muted">Team total includes official standings adjustments of ' + adj.map(a => (a.points > 0 ? '+' : '') + a.points + ' (' + esc(dn(a.driver)) + ')').join(', ') + '.</p>' : '') + '</div>';
    if (drivers.length >= 2) {
      const [a, b] = drivers;
      let wa = 0, wb = 0;
      for (const r of a.rs) {
        const o = b.rs.find(x => x.round === r.round);
        if (!o || (!classified(r) && !classified(o))) continue;
        const pa = classified(r) ? r.position : 100, pb = classified(o) ? o.position : 100;
        pa < pb ? wa++ : wb++;
      }
      html += '<div class="panel"><h2>Head-to-head</h2><p>' + navLink(driverUrl(a.n), a.n) + ' ' + wa + '–' + wb + ' ' + navLink(driverUrl(b.n), b.n) + ' <span class="muted">(races both started; the higher classified driver scores)</span></p><div class="archive-links"><a href="#rivalry/' + encodeURIComponent(a.n) + '/' + encodeURIComponent(b.n) + '/' + season + '">Full head-to-head →</a></div></div>';
    }
    const rounds = [...new Set(rows.map(r => r.round))].sort((x, y) => x - y);
    html += '<div class="panel"><h2>Points by round</h2>' + archiveTable(['Round', ...drivers.map(d => d.n), 'Team'], rounds.map(rd => {
      const race = DB.races.find(r => r.season === season && r.round === rd);
      const cells = drivers.map(d => { const r = d.rs.find(x => x.round === rd); return r ? (classified(r) ? 'P' + r.position : r.status) + ' · ' + (r.points || 0) : '-'; });
      return [race ? navLink(raceUrl(race), 'R' + rd + ' ' + race.event) : 'R' + rd, ...cells, rows.filter(r => r.round === rd).reduce((s, r) => s + (Number(r.points) || 0), 0)];
    })) + '</div>';
    return html;
  }

  // ---------- Routing ----------
  const coreRoute = archiveRoute;
  archiveRoute = function () {
    const parts = decodeURIComponent(location.hash.slice(1)).split('/');
    if (parts[0] === 'stakes') return stakesPage(parts[1]);
    if (parts[0] === 'progress') return progressPage(parts[1], parts[2]);
    if (parts[0] === 'team' && parts.length >= 2) return teamPage(parts[1], parts[2]);
    return coreRoute();
  };
  const coreRender = render;
  render = function () {
    const r = coreRender.apply(this, arguments);
    const section = document.getElementById('content');
    bindProgress(section);
    if (/^#(stakes|progress|team)\//.test(location.hash)) {
      document.querySelectorAll('#destinationNav a').forEach(a => (a.dataset.destination === 'championship' ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
      section.querySelector('[data-back]')?.addEventListener('click', () => { location.hash = '#section/championship'; }, { once: true });
    }
    return r;
  };
  window.pfrlChampionshipLinks = season => links(season);
  window.pfrlSeasonTable = table; window.pfrlTeamColour = teamColour; // used by js/hub.js
  if (/^#(stakes|progress|team)\//.test(location.hash)) render();
})();
