/* notifications (Mark, 31 Dec 2026): new questions, last chance, your article */
window.pfrlPush=window.pfrlPush||(function(){
 const u8=k=>{const p='='.repeat((4-k.length%4)%4),b=atob((k+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0));};
 const ok=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 const ios=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)&&!(navigator.standalone||matchMedia('(display-mode: standalone)').matches);
 async function reg(){return navigator.serviceWorker.register('/push-sw.js',{scope:'/push/'});}
 async function state(){if(!ok())return ios()?'ios':'no';if(Notification.permission==='denied')return 'blocked';try{const r=await navigator.serviceWorker.getRegistration('/push/');const s=r&&await r.pushManager.getSubscription();return s&&Notification.permission==='granted'?'on':'off';}catch{return 'off';}}
 async function on(){if(!ok())return state();if(await Notification.requestPermission()!=='granted')return state();const r=await reg();await navigator.serviceWorker.ready.catch(()=>{});const key=await (await fetch('/api/push/key')).text();
  let s=await r.pushManager.getSubscription();if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(key)});
  const res=await fetch('/api/push/sub',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(s.toJSON())});if(!res.ok){await s.unsubscribe().catch(()=>{});throw new Error((await res.json().catch(()=>({}))).error||'Could not turn them on.');}return 'on';}
 async function off(){const r=await navigator.serviceWorker.getRegistration('/push/');const s=r&&await r.pushManager.getSubscription();if(s){await fetch('/api/push/sub',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:s.endpoint})});await s.unsubscribe();}return 'off';}
 const TXT={on:'🔔 Notifications are on. <button type="button" data-push="off">Turn off</button>',off:'<button type="button" class="pushbtn" data-push="on">🔔 Turn on notifications</button> <span>Get told when there are questions for you, and when your article is up.</span>',blocked:'Notifications are blocked for this site. Allow them in your browser settings to get them.',ios:'On iPhone: tap Share, then Add to Home Screen, open PFRL from your home screen, and turn notifications on there.',no:'This browser can’t show notifications.'};
 async function mount(el){if(!el)return;const draw=async st=>{el.innerHTML=TXT[st||await state()];};await draw();el.addEventListener('click',async e=>{const b=e.target.closest('[data-push]');if(!b)return;b.disabled=true;try{await draw(b.dataset.push==='on'?await on():await off());}catch(x){el.insertAdjacentHTML('beforeend','<span class="pusherr"> '+String(x.message||x).replace(/</g,'&lt;')+'</span>');b.disabled=false;}});}
 return {mount,state};})();

// PFRL one-place hub (Dec 2026): a compact header and menu on every page, and compact, fully linked
// Home, Races, Race, Standings, Drivers, Teams and Articles pages. Older deep pages (driver, team,
// circuit, records, practice, explore, What's at stake, progression) keep working inside the same shell.
// Spaces for race data from Brad's PFRL Racing Director are placeholders only (marked "brad-slot").
// D2 racing look (Dec 2026): banner on Home, slanted tabs, kerb stripe, Exo 2, phone tab bar. Styles in css/d2.css.
(function () {
  'use strict';
  // One site (Mark, 10 Dec): when the Stats Centre is served by the Driver Studio itself, helmet links stay on this address
  const STUDIO_HOST = 'pfrl-driver-studio.pfrlpaddock.workers.dev', ONE_SITE = [STUDIO_HOST, 'pfrl.co.uk', 'www.pfrl.co.uk', 'pfrl-mobile-preview.pfrlpaddock.workers.dev'].includes(location.hostname); // the isolated mobile preview uses its own data, never the live worker's
  const STUDIO = ONE_SITE ? '' : 'https://' + STUDIO_HOST;
  // seasons with results, plus a season that's only on the calendar so far (so its tab shows before race 1)
  const seasons = [...new Set([...DB.races.map(r => r.season), ...upcomingRaces.map(u => u.season)])].sort((a, b) => b - a);
  // the new season is the current one as soon as its calendar is on the site (Mark, 20 Dec 2026: "live like a new season"), so every page shows it before its first race
  const current = Math.max(...DB.races.map(r => r.season), ...(typeof upcomingRaces !== 'undefined' ? upcomingRaces.map(u => u.season) : []));
  const dn = n => (window.displayName ? displayName(n) : n);
  const colour = t => (window.pfrlTeamColour ? pfrlTeamColour(normTeam(t)) : '#b2a8a0');
  const stable = (s, through) => pfrlSeasonTable(Number(s), through ?? 99);
  const teamUrl = (t, s) => '#team/' + encodeURIComponent(normTeam(t)) + '/' + s;
  const reg = (typeof DRIVERS !== 'undefined' && DRIVERS.drivers) || {};
  // race number: the driver register, else the season roster (a new driver isn't in the register yet)
  // the Season roster comes first for number and flag, so a change or a new driver shows on every page (Mark, 25 Dec 2026)
  const rosterNum = name => typeof currentRoster !== 'undefined' ? currentRoster.find(r => String(r.id).toLowerCase().replace(/[^a-z0-9]/g, '') === String(name).toLowerCase().replace(/[^a-z0-9]/g, '') || r.name === name || String(r.name).toLowerCase().replace(/[^a-z0-9]/g, '') === String(reg[name]?.display || '').toLowerCase().replace(/[^a-z0-9]/g, ''))?.number ?? null : null;
  const num = name => rosterNum(name) ?? reg[name]?.number ?? null; window.pfrlNum = num;
  // a driver new this season has no country in the register yet: take it from the season line-up (Mark, 20 Dec 2026)
  // she/her for drivers marked "pronoun": "she" in drivers.js (Mark, 21 Dec 2026: "Samantha is a her"); he/his otherwise
  const isShe = n => reg[n]?.pronoun === 'she';
  const sheText = (n, t) => isShe(n) ? String(t).replace(/\bhimself\b/g, 'herself').replace(/\bhim\b/g, 'her').replace(/\bhis\b/g, 'her').replace(/\bhe\b/g, 'she').replace(/\bHis\b/g, 'Her').replace(/\bHe\b/g, 'She') : t;
  const rosterCountry = n => { if (typeof currentRoster === 'undefined') return null; const q = String(n || '').toLowerCase().replace(/[^a-z0-9]/g, ''); const r = currentRoster.find(x => x.id.replace(/[^a-z0-9]/g, '') === q || String(x.name).toLowerCase().replace(/[^a-z0-9]/g, '') === q || String(reg[n]?.display || '').toLowerCase().replace(/[^a-z0-9]/g, '') === String(x.name).toLowerCase().replace(/[^a-z0-9]/g, '')); return r?.country || null; };
  const cflag = c => /^[a-z]{2}(-[a-z]{3})?$/.test(String(c || '')) ? '<img class="d2-flag" src="assets/flags/' + c + '.png" alt="" width="16" height="12" loading="lazy">' : ''; // a roster flag for a driver with no results yet (25 Dec 2026)
  // reserves: how they get a seat, and the full-time seats still free (Mark, 27 Dec 2026)
  const resNote = myDriver => (ro => { if (!ro || !/reserve/.test(ro.role || '')) return ''; const R = currentRoster, ft = R.filter(r => r.role === 'full-time').length, seats = typeof currentSeats !== 'undefined' ? currentSeats : 22, left = Math.max(0, seats - ft);
          setTimeout(() => fetch('/p/checkin').then(r => r.ok ? r.json() : null).then(j => { const c = j?.checkin, el = document.getElementById('d2-resfree'); if (!c || !el || !(c.teams || []).length) return; const ins = c.teams.reduce((n, t) => n + (t.drivers || []).length, 0), free = Math.max(0, c.teams.length * 2 - ins);
            el.textContent = ' Check-in is open: ' + free + ' seat' + (free === 1 ? '' : 's') + ' free so far.'; }).catch(() => { }), 0);
          return '<div class="d2-mb d2-resnote" style="grid-column:1/-1"><small>You\'re a reserve</small><em>Check in on Discord for each race you can do. If there\'s a free seat, you race.<span id="d2-resfree"></span></em>' +
            (left ? '<em class="d2-resft"><b>' + left + ' full-time seat' + (left === 1 ? '' : 's') + ' left.</b> Want to race every week? <a href="/driversignup">Ask for a full-time seat</a></em>' : '') + '</div>'; })(typeof currentRoster !== 'undefined' ? currentRoster.find(r => String(r.id).replace(/[^a-z0-9]/g, '') === String(myDriver).toLowerCase().replace(/[^a-z0-9]/g, '') || String(r.name).toLowerCase().replace(/[^a-z0-9]/g, '') === String(myDriver).toLowerCase().replace(/[^a-z0-9]/g, '')) : null);
  const countryOf = n => rosterCountry(n) || reg[n]?.country || null;
  const flag = n => { const c = countryOf(n); return c ? '<img class="d2-flag" src="assets/flags/' + c + '.png" alt="" width="16" height="12" loading="lazy">' : ''; };
  const fin = r => r.status === 'Finished' && Number.isFinite(r.position);
  const roundsOf = s => DB.races.filter(r => r.season === s && r.round >= 1).sort((a, b) => a.round - b.round);
  const raceRows = r => DB.results.filter(x => x.season === r.season && x.round === r.round)
    .sort((a, b) => (fin(a) ? a.position : 99) - (fin(b) ? b.position : 99) || (a.sourceOrder || 0) - (b.sourceOrder || 0));
  const ukDate = d => d ? new Date(d + (d.length === 10 ? 'T12:00:00Z' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' }) : '';
  const gp = (e, r) => esc((r && typeof articleRaceNames !== 'undefined' && articleRaceNames[r.season + '-' + r.round]) || e) + ' Grand Prix';

  // ---------- small building blocks ----------
  // a name that is no PFRL driver (an unmatched in-game name like DIX38259) is plain text, not a link to "Page not found" (Mark, 30 Dec 2026)
  const isDriver = n => driverNames.includes(n) || (typeof rosterOf === 'function' && !!rosterOf(n)) || !!(window.DRIVERS?.drivers?.[n]);
  const dLink = (name, extra = '') => (isDriver(name) ? '<a class="hub-driver" href="' + driverUrl(name) + '">' + esc(dn(name)) + '</a>' : '<span class="hub-driver">' + esc(dn(name)) + '</span>') + extra;
  // only teams with a logo file (Season 10's Kick Sauber and the 'Reserve' entries have none): no missing-file requests
  const LOGOS = new Set(['alpine', 'aston-martin', 'audi', 'cadillac', 'ferrari', 'haas', 'mclaren', 'mercedes', 'racing-bulls', 'red-bull', 'williams']);
  const logo = t => { const slug = normTeam(t).toLowerCase().replace(/[^a-z0-9]+/g, '-'); if (!LOGOS.has(slug)) return ''; return '<img class="d2-tl" src="assets/teams/mark/' + slug + '.png" alt="" onerror="this.remove()">'; };
  const TRACK_FLAGS = { Italy: 'it', 'Great Britain': 'gb', Belgium: 'be', 'United States': 'us', 'Saudi Arabia': 'sa', Canada: 'ca', China: 'cn', Shanghai: 'cn', Suzuka: 'jp', Interlagos: 'br', Lusail: 'qa', 'Mexico City': 'mx', Hungaroring: 'hu', 'Red Bull Ring': 'at', Zandvoort: 'nl', 'Yas Marina': 'ae', Madrid: 'es', Bahrain: 'bh', Baku: 'az', Azerbaijan: 'az', Barcelona: 'es', Madring: 'es', Melbourne: 'au', Australia: 'au', Hungary: 'hu', Monza: 'it', Netherlands: 'nl', Silverstone: 'gb', 'Spa-Francorchamps': 'be', 'Las Vegas': 'us', Austin: 'us', Miami: 'us', Austria: 'at', 'Abu Dhabi': 'ae', Monaco: 'mc', Mexico: 'mx', Brazil: 'br', Qatar: 'qa', Japan: 'jp', Singapore: 'sg' };
  const tflag = e => { const c = TRACK_FLAGS[e]; return c ? '<img class="d2-flag" src="assets/flags/' + c + '.png" alt="" width="16" height="12">' : ''; };
  const tLink = (team, s) => '<a class="hub-team" style="--tc:' + colour(team) + '" href="' + teamUrl(team, s) + '">' + logo(team) + '<i style="--c:' + colour(team) + '"></i>' + esc(normTeam(team)) + '</a>';
  const rLink = (r, label) => '<a href="' + raceUrl(r) + '">' + (label || gp(r.event, r)) + '</a>';
  const prov = () => ''; // no P markers (Mark, 10 Dec): one Provisional line instead
  const chips = (items, active) => '<div class="hub-chips">' + items.map(([href, label]) => '<a href="' + href + '"' + (label === active ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') + '</div>';
  const seasonChips = (base, s, extra = []) => chips([...seasons.map(x => ['#' + base + '/' + x, 'Season ' + x]), ...extra], 'Season ' + s);
  const tbl = (cls, head, rows) => '<div class="hub-tablewrap"><table class="hub-table ' + cls + '" data-mobile-audited="true"><thead><tr>' + head.map(h => '<th' + (['Starts', 'Wins', 'Podiums', 'Poles', 'Top 5', 'Top 10', 'Fastest laps', 'DOTD', 'Races', 'Best', 'Pts', 'Pos', 'Gap', 'Grid', 'Qual', 'Finish', '+/−', 'Best lap', 'Time'].includes(h) ? ' class="n"' : '') + '>' + h + '</th>').join('') + '</tr></thead><tbody>' + (rows.length ? rows.join('') : '<tr><td colspan="' + head.length + '" class="muted">Nothing recorded yet.</td></tr>') + '</tbody></table></div>';
  // wet sessions (Mark, 11 Dec 2026): a small raindrop where we know qualifying or the race was wet ("wet": "quali", "race" or "both" on the race)
  const raceOf = r => r && (r.wet !== undefined || r.winner !== undefined ? r : DB.races.find(x => x.season === r.season && x.round === r.round));
  // wet tyre icons (Mark, 11 Dec 2026): green band and Q for wet qualifying, blue band and R for a wet race
  const TYRE = part => { const c = part === 'quali' ? '#2DBE5A' : '#2F7BFF', l = part === 'quali' ? 'Q' : 'R'; return '<svg class="d2-tyreic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#0b0b0d" stroke="' + c + '" stroke-width="3.6"/><text x="12" y="16.4" text-anchor="middle" font-family="Exo 2,Arial,sans-serif" font-weight="900" font-size="12.5" fill="#fff">' + l + '</text></svg>'; };
  const WET = (r, part) => { const rc = raceOf(r); return rc && (rc.wet === part || rc.wet === 'both' || part === 'quali' && rc.wet === 'quali-mixed') ? '<span class="d2-wet" title="Wet ' + (part === 'quali' ? 'qualifying' : 'race') + '" aria-label="Wet ' + (part === 'quali' ? 'qualifying' : 'race') + '">' + TYRE(part) + '</span>' : ''; };
  const MIXED = r => ['mixed', 'quali-mixed'].includes(raceOf(r)?.wet); // a wet spell in a dry race (Mark, 22 Dec 2026)
  const WETS = r => WET(r, 'quali') || WET(r, 'race') || MIXED(r) ? '<span class="d2-wettag">' + (WET(r, 'quali') && WET(r, 'race') ? WET(r, 'race') + 'Wet qualifying and race' : WET(r, 'quali') && MIXED(r) ? WET(r, 'quali') + 'Wet qualifying, mixed conditions in the race' : WET(r, 'quali') ? WET(r, 'quali') + 'Wet qualifying' : MIXED(r) ? TYRE('race') + 'Mixed conditions in the race' : WET(r, 'race') + 'Wet race') + '</span>' : '';
  const card = (title, body, more) => '<section class="hub-card"><div class="hub-card-head"><h2>' + title + '</h2>' + (more || '') + '</div>' + body + '</section>';
  // a card that folds shut on a phone, tap the heading to open it (Mark, 1 Jan 2027: driver pages far too long on a phone)
  // each folded card remembers open or shut on this phone (Mark, 1 Jan 2027)
  const rOpen = () => { try { return localStorage.getItem('pfrl.fold.latest result') === '1'; } catch { return false; } };
  document.addEventListener('click', e => { const h = e.target.closest('.d2-rfold .d2-line'); if (!h || e.target.closest('a,button')) return; const on = h.closest('.d2-rfold').classList.toggle('open'); try { localStorage.setItem('pfrl.fold.latest result', on ? '1' : '0'); } catch { } });
  const foldKey = t => 'pfrl.fold.' + String(t).replace(/<[^>]*>/g, '').trim().toLowerCase();
  const fcard = (title, body, more) => { let open = false; try { open = localStorage.getItem(foldKey(title)) === '1'; } catch { } return card(title, body, more).replace('<section class="hub-card">', '<section class="hub-card d2-fold' + (open ? ' open' : '') + '">'); };
  document.addEventListener('click', e => { const h = e.target.closest('.d2-fold > .hub-card-head'); if (!h || e.target.closest('a,button')) return; const on = h.parentElement.classList.toggle('open'); try { localStorage.setItem(foldKey(h.querySelector('h2')?.textContent || ''), on ? '1' : '0'); } catch { } });
  const more = (href, label) => '<a class="hub-more" href="' + href + '">' + label + ' →</a>';
  const articles = r => raceArticles[r.season + '-' + r.round] || {};
  const articleLinks = (r, small) => {
    const a = articles(r);
    return [['preview', 'Preview'], ['review', 'Review'], ['replay', 'Race replay']].filter(([k]) => a[k])
      .map(([k, l]) => '<a class="hub-btn' + (small ? ' small' : '') + '" href="' + esc(a[k]) + '" target="_blank" rel="noopener noreferrer">' + l + ' ↗</a>').join('');
  };
  // Brad's Racing Director: reserved space only (no data yet)
  const bradSlot = (title, text) => '<div class="brad-slot"><b>' + title + '</b><span>' + text + '</span><small>Coming soon</small></div>';
  const nextRace = () => [...upcomingRaces, ...(typeof preSeasonRaces !== 'undefined' ? preSeasonRaces : [])].filter(u => !DB.races.some(r => r.season === u.season && r.round === u.round) && Date.parse(u.start) > Date.now() - 3 * 3600e3).sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
  const latestRace = () => DB.races.filter(r => r.round >= 1).sort((a, b) => b.season - a.season || b.round - a.round)[0];
  const countdown = t => { const ms = Date.parse(t) - Date.now(); if (ms <= 0) return 'Racing now'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d ? 'in ' + d + ' day' + (d > 1 ? 's' : '') + (h ? ' ' + h + ' h' : '') : 'in ' + h + ' h ' + Math.floor(ms % 36e5 / 6e4) + ' min'; };
  const ukTime = t => new Date(t).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK';

  // reserve tag, as on the approved standings graphics: grey R mark and "Reserve" instead of a team
  const RES = '<span class="d2-res"><b class="rlogo"><img src="assets/brand/reserve-r.png" alt="R" width="20" height="20"></b><i></i>Reserve</span>'; // the reserve R logo (Mark, 20 Dec 2026)
  const LEFT = '<span class="d2-res" title="Left PFRL"><b>L</b><i></i>Left PFRL</span>'; // Mark, 16 Dec 2026 // R box in the logo slot and a grey bar, so "Reserve" lines up with the team names (Mark, 11 Dec)
  function standingsTable(s, limit, compact) {
    const st = stable(s), lead = st.drivers[0]?.points || 0;
    let mine = ''; try { mine = localStorage.getItem(myDriverKey) || ''; } catch { }
    // places gained or lost since the round before (Mark, 11 Dec 2026)
    const rs = DB.races.filter(r => r.season === s && r.round >= 1).map(r => r.round).sort((a, b) => a - b), prevRound = rs[rs.length - 2];
    const before = prevRound ? stable(s, prevRound).drivers.map(d => d.name) : [];
    const move = (d, i) => { const k = before.indexOf(d.name); if (!prevRound || k < 0) return '<span class="lvl">new</span>'; const g = k - i; return g > 0 ? '<span class="up">▲' + g + '</span>' : g < 0 ? '<span class="down">▼' + (-g) + '</span>' : '<span class="lvl">=</span>'; };
    const gapCell = (list, i, pts) => '<td class="n muted d2-gapc" data-ahead="' + (i ? (list[i - 1].points - pts ? '−' + (list[i - 1].points - pts) : '=') : 'Leader') + '" data-lead="' + (i ? (lead - pts ? '−' + (lead - pts) : '=') : 'Leader') + '">' + (i ? (list[i - 1].points - pts ? '−' + (list[i - 1].points - pts) : '=') : 'Leader') + '</td>';
    return tbl(compact ? 'hub-standings' : 'hub-standings full', compact ? ['#', 'Driver', 'Pts', 'Gap'] : ['#', 'Driver', 'Team', 'Starts', 'Wins', '+/−', 'Pts', 'Gap'],
      st.drivers.slice(0, limit || 99).map((d, i) => '<tr class="' + (d.reserve || d.leftPfrl ? 'res' : '') + (d.name === mine ? ' me' : '') + '"><td class="pos">' + (i + 1) + '</td><td>' + flag(d.name) + dLink(d.name) + (compact ? '<small class="hub-sub">' + (d.leftPfrl ? LEFT : d.reserve ? RES : logo(d.team) + '<i style="--c:' + colour(d.team) + '"></i>' + esc(d.team)) + '</small>' : '') + '</td>' +
        (compact ? '' : '<td class="d2-teamc">' + (d.leftPfrl ? LEFT : d.reserve ? RES : tLink(d.team, s)) + '</td><td class="n d2-hide-m">' + d.starts + '</td><td class="n d2-hide-m">' + d.wins + '</td><td class="n d2-move">' + move(d, i) + '</td>') +
        '<td class="n b">' + d.points + prov(d.prov) + '</td>' + gapCell(st.drivers, i, d.points) + '</tr>'));
  }
  function teamsTable(s, limit) {
    const st = stable(s), lead = st.teams[0]?.points || 0;
    let mine = ''; try { mine = localStorage.getItem(myDriverKey) || ''; } catch { }
    const myTeam = st.drivers.find(d => d.name === mine && !d.reserve)?.team;
    // each team's drivers, from race seats only (reserve points don't count for the team) (Mark, 11 Dec 2026)
    const seatPts = t => { const by = {}; for (const r of DB.results.filter(x => x.season === s && x.round >= 1 && normTeam(x.team) === normTeam(t) && x.constructorEligible !== false)) by[r.driver] = (by[r.driver] || 0) + (r.points || 0); return Object.entries(by).sort((a, b) => b[1] - a[1]).map(([n, p]) => esc(dn(n)) + ' ' + p).join(' · '); };
    return tbl('hub-standings d2-teamsplit', ['#', 'Team', 'Wins', 'Pts', 'Gap'], st.teams.slice(0, limit || 99).map((t, i) =>
      '<tr class="' + (normTeam(t.name) === normTeam(myTeam || '') ? 'me' : '') + '"><td class="pos">' + (i + 1) + '</td><td>' + tLink(t.name, s) + '<small class="d2-split">' + seatPts(t.name) + '</small></td><td class="n">' + t.wins + '</td><td class="n b">' + t.points + prov(t.prov) + '</td><td class="n muted d2-gapc" data-ahead="' + (i ? (st.teams[i - 1].points - t.points ? '−' + (st.teams[i - 1].points - t.points) : '=') : 'Leader') + '" data-lead="' + (i ? (lead - t.points ? '−' + (lead - t.points) : '=') : 'Leader') + '">' + (i ? (st.teams[i - 1].points - t.points ? '−' + (st.teams[i - 1].points - t.points) : '=') : 'Leader') + '</td></tr>'));
  }


  // ---------- pages ----------
  // ---------- race photos and videos (data/photos.js): grid and full-screen viewer ----------
  const mediaOf = key => ((typeof racePhotos !== 'undefined' && racePhotos[key]?.media) || []);
  function mediaGrid(key) {
    const m = mediaOf(key);
    const add = '<div class="hub-actions"><a class="hub-btn primary" href="' + STUDIO + '/photos"' + (ONE_SITE ? '' : ' target="_blank" rel="noopener"') + '>Add your photos</a></div>';
    if (!m.length) return card('Photos and videos', '<p class="muted">No photos from this race yet. Raced in it? Share your screenshots and clips.</p>' + add);
    return card('Photos and videos', add + '<div class="d2-media">' + m.map((x, i) => '<button class="d2-thumb" data-media="' + key + '" data-i="' + i + '" aria-label="Open ' + esc(x.caption || 'photo') + '">' +
      (x.type === 'video' ? '<span class="d2-play">▶</span>' : '') + '<img src="' + esc(x.thumb || x.src || (x.youtube ? 'https://i.ytimg.com/vi/' + encodeURIComponent(x.youtube) + '/hqdefault.jpg' : '')) + '" alt="" loading="lazy"></button>').join('') + '</div>');
  }
  function openMedia(key, i) {
    const m = mediaOf(key); if (!m.length) return;
    let box = document.getElementById('d2Lightbox');
    if (!box) { box = document.createElement('div'); box.id = 'd2Lightbox'; box.className = 'd2-lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.append(box); }
    const show = n => {
      i = (n + m.length) % m.length; const x = m[i];
      const body = x.type === 'video' ? (x.youtube ? '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(x.youtube) + '?autoplay=1" title="' + esc(x.caption || 'Race video') + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>' : '<a class="hub-btn primary" href="' + esc(x.url || '#') + '" target="_blank" rel="noopener noreferrer">Watch the video ↗</a>')
        : '<img src="' + esc(x.src) + '" alt="' + esc(x.caption || '') + '">';
      box.innerHTML = '<button class="d2-lb-close" aria-label="Close">×</button>' + (m.length > 1 ? '<button class="d2-lb-prev" aria-label="Previous">‹</button><button class="d2-lb-next" aria-label="Next">›</button>' : '') +
        '<figure>' + body + '<figcaption><span>' + esc(x.caption || '') + '</span>' + (x.credit ? '<small>' + (x.type === 'video' ? 'Video' : 'Photo') + ': ' + esc(x.credit) + '</small>' : '') + (m.length > 1 ? '<small>' + (i + 1) + ' / ' + m.length + '</small>' : '') + '</figcaption></figure>';
      box.querySelector('.d2-lb-close').onclick = close;
      box.querySelector('.d2-lb-prev')?.addEventListener('click', e => { e.stopPropagation(); show(i - 1); });
      box.querySelector('.d2-lb-next')?.addEventListener('click', e => { e.stopPropagation(); show(i + 1); });
    };
    const key2 = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); };
    let x0 = null;
    const close = () => { box.hidden = true; box.innerHTML = ''; document.removeEventListener('keydown', key2); document.body.classList.remove('d2-noscroll'); };
    box.onclick = e => { if (e.target === box || e.target.tagName === 'FIGURE') close(); };
    box.ontouchstart = e => { x0 = e.touches[0].clientX; };
    box.ontouchend = e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); };
    document.addEventListener('keydown', key2); document.body.classList.add('d2-noscroll');
    box.hidden = false; show(i);
  }
  document.addEventListener('click', e => { const row = e.target.closest('[data-href]'); if (row && !e.target.closest('a,button')) location.hash = row.dataset.href.replace(/^#/, ''); });
  // gap to the car ahead or to the leader (Mark, 11 Dec 2026)
  document.addEventListener('click', e => { const b = e.target.closest('[data-gap]'); if (!b) return; const k = b.dataset.gap; b.parentElement.querySelectorAll('[data-gap]').forEach(x => x.setAttribute('aria-pressed', x === b)); document.querySelectorAll('.d2-gapc').forEach(c => { c.textContent = c.dataset[k === 'lead' ? 'lead' : 'ahead']; }); });
  document.addEventListener('click', e => { if (e.target.closest('a[data-card]')) { try { sessionStorage.setItem('pfrl.goCard', '1'); } catch { } } });
  document.addEventListener('click', e => { const t = e.target.closest('[data-media]'); if (t) { e.preventDefault(); openMedia(t.dataset.media, Number(t.dataset.i) || 0); } });
  document.addEventListener('keydown', e => { const t = e.target.closest?.('[data-media]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openMedia(t.dataset.media, Number(t.dataset.i) || 0); } });

  // ---------- every driver gets a moment (driver-happiness test) ----------
  function movers(race) {
    const s = race.season, rd = race.round, rows = raceRows(race), out = [];
    const before = stable(s, rd - 1), after = stable(s, rd);
    const pts = (t, n) => t.drivers.find(d => d.name === n)?.points || 0;
    const gains = rows.filter(r => fin(r) && Number.isFinite(r.grid) && r.grid - r.position >= 3).sort((a, b) => (b.grid - b.position) - (a.grid - a.position));
    if (gains[0]) out.push(['▲' + (gains[0].grid - gains[0].position), dLink(gains[0].driver), 'P' + gains[0].grid + ' to P' + gains[0].position]);
    for (const r of rows) {
      if (!r.points) continue;
      const was = pts(before, r.driver), now = pts(after, r.driver);
      if (was === 0 && now > 0) { out.push(['1st', dLink(r.driver), 'first points this season']); continue; }
      const m = [50, 100, 150, 200, 250, 300].find(x => was < x && now >= x);
      if (m) out.push([m, dLink(r.driver), 'reaches ' + m + ' points']);
    }
    const all = DB.results.filter(x => x.round >= 1);
    for (const r of rows.filter(r => fin(r) && r.position <= 3)) {
      const prior = all.filter(x => x.driver === r.driver && (x.season < s || (x.season === s && x.round < rd)));
      if (r.position === 1 && !prior.some(x => fin(x) && x.position === 1)) out.push(['WIN', dLink(r.driver), 'first PFRL win']);
      else if (!prior.some(x => fin(x) && x.position <= 3)) out.push(['P' + r.position, dLink(r.driver), 'first PFRL podium']);
    }
    const streak = rows.filter(r => r.points).map(r => { const mine = all.filter(x => x.driver === r.driver && x.season === s && x.round <= rd); return [r.driver, mine.length, mine.every(x => x.points > 0)]; })
      .filter(x => x[2] && x[1] >= 8).sort((a, b) => b[1] - a[1])[0];
    if (streak) out.push([streak[1] + '/' + streak[1], dLink(streak[0]), 'points in every start this season']);
    return out.slice(0, 4);
  }
  // "My driver" lists current drivers and reserves only (data/current.js)
  function pickable() {
    const key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ids = new Set((typeof currentDriverIds !== 'undefined' ? currentDriverIds : []).map(key));
    const list = ids.size ? driverNames.filter(n => ids.has(key(n)) || ids.has(key(dn(n)))) : driverNames.slice();
    // new drivers with no PFRL results yet (Johny, SteveO, Dix…) are on the roster too (23 Dec 2026)
    if (ids.size && typeof currentRoster !== 'undefined') for (const e of currentRoster) if (e.role !== 'commentator' && !list.some(n => key(n) === key(e.id) || key(dn(n)) === key(e.name) || key(n) === key(e.name))) list.push(Object.keys(reg).find(k => key(k) === key(e.name) || key(k) === key(e.id)) || e.name);
    return list.sort((a, b) => dn(a).localeCompare(dn(b)));
  }
  // Driver Studio id for a Stats Centre driver (for their helmet)
  function studioId(n) {
    const key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ids = typeof currentDriverIds !== 'undefined' ? currentDriverIds : [];
    return ids.find(id => key(id) === key(n) || key(id) === key(dn(n))) || dn(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  const teamLogo = t => { const slug = normTeam(t).toLowerCase().replace(/[^a-z0-9]+/g, '-'); if (!LOGOS.has(slug)) return ''; return '<img class="d2-teamlogo" src="assets/teams/' + slug + '.png" alt="' + esc(normTeam(t)) + '" title="' + esc(normTeam(t)) + '" onerror="this.remove()">'; };
  function myMoments(name, s) {
    const mine = DB.results.filter(r => r.driver === name && r.season === s && r.round >= 1);
    const best = mine.filter(fin).sort((a, b) => a.position - b.position)[0];
    const out = [];
    const q = mine.filter(r => Number.isFinite(r.qual)).sort((a, b) => a.qual - b.qual || a.round - b.round)[0];
    const rn = r => esc(articleRaceNames?.[s + '-' + r.round] || r.event);
    if (q) out.push('<a class="d2-stat" href="#race/' + s + '/' + q.round + '"><small>Best quali</small><b>P' + q.qual + '</b><em>' + rn(q) + '</em></a>');
    if (best) out.push('<a class="d2-stat" href="#race/' + s + '/' + best.round + '"><small>Best finish</small><b>P' + best.position + '</b><em>' + rn(best) + '</em></a>');
    const mates = {};
    for (const r of mine) for (const o of DB.results.filter(x => x.season === s && x.round === r.round && x.driver !== name && normTeam(x.team) === normTeam(r.team) && x.constructorEligible !== false)) {
      const a = fin(r) ? r.position : 99, b = fin(o) ? o.position : 99; if (a === 99 && b === 99) continue;
      const m = mates[o.driver] ||= [0, 0]; a < b ? m[0]++ : m[1]++;
    }
    const mate = Object.entries(mates).sort((x, y) => (y[1][0] + y[1][1]) - (x[1][0] + x[1][1]))[0];
    return out.join('');
  }

  // Interviews (Articles chat brief, 16 Dec 2026): a signed-in driver with an open interview sees it at the top of Home
  function interviewCard() {
    if (!(ONE_SITE || /^(127\.0\.0\.1|localhost)$/.test(location.hostname))) return;
    (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)).then(me => me ? (window.pfrlIv ??= fetch('/api/interview').then(r => r.ok ? r.json() : null).catch(() => null)) : null).then(d => { // signed-in only (no error for visitors, 21 Dec 2026)
      const box = document.getElementById('content'), open = (d?.items || []).filter(x => x.open);
      // a pop-up as well, once a visit, until they've sent their answers (Mark, 31 Dec 2026)
      const todo = open.find(y => !y.sentAt); let seen = null; try { seen = sessionStorage.getItem('pfrl.ivpop'); } catch { }
      if (todo && seen !== todo.id && !document.getElementById('d2IvPop')) {
      try { sessionStorage.setItem('pfrl.ivpop', todo.id); } catch { }
      const n = (todo.questions || []).length, pop = document.createElement('div'); pop.id = 'd2IvPop'; pop.className = 'd2-ivpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('aria-labelledby', 'd2IvPopT');
      pop.innerHTML = '<div class="d2-ivpop-box"><span class="d2-tab o">PFRL Paddock</span><h2 id="d2IvPopT">' + (todo.name ? esc(dn(todo.name)) + ', you' : 'You') + '’ve got ' + (n ? n + ' ' : '') + 'questions waiting</h2><p>' + esc(todo.title) + '. Your answers go into the article, word for word.' +
        (todo.replyBy ? ' Reply by ' + esc(new Date(todo.replyBy).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '.' : '') + '</p><div class="d2-ivpop-acts"><a class="hub-btn" href="/interview">Answer my questions</a><button type="button" class="d2-ivpop-later">Later</button></div></div>';
      const close = () => pop.remove(); pop.addEventListener('click', e => { if (e.target === pop || e.target.closest('.d2-ivpop-later')) close(); });
      document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
      document.body.append(pop); pop.querySelector('a').focus();
      }
      if (!box || !open.length || document.getElementById('d2Interview') || !/^#?(home)?$/.test(location.hash)) return;
      const x = open[0], sent = open.every(y => y.sentAt);
      if (sent && !x.article) return; // gone from Home once their answers are sent; back only when the article with their words is up (Mark, 31 Dec 2026)
      // themed with the presenters, so it's there after the pop-up is closed (Mark, 31 Dec 2026)
      const NM = { jess: 'Jess', jack: 'Jack', holly: 'Holly', dusty: 'Dusty', ollie: 'Ollie' }, cast = ['jess', ...['jack', 'holly', 'dusty', 'ollie'].filter(w => (x.voices || []).includes(w))]; if (cast.length < 2) cast.push('jack', 'dusty');
      const castNames = cast.map(w => NM[w]).slice(0, -1).join(', ') + ' and ' + NM[cast.at(-1)];
      const last = !x.sentAt && x.replyBy && Date.parse(x.replyBy) - Date.now() < 24 * 3600e3, ans = (x.answers || []).filter(a => String(a || '').trim()).length, n = (x.questions || []).length, by = x.replyBy ? new Date(x.replyBy).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
      box.insertAdjacentHTML('afterbegin', '<section id="d2Interview" class="hub-card d2-ivcard' + (last ? ' last' : '') + '"><div class="d2-ivfaces">' + cast.map(w => '<img src="/p/presenter?v=7&who=' + w + '" alt="" loading="lazy">').join('') + '</div><div class="d2-ivtxt"><span class="d2-tab o">PFRL Paddock interview</span><h2>' +
        (x.article ? 'Your words are in the article!' : sent ? 'Answers sent, thank you!' : last ? 'Last chance! Replies close at ' + esc(new Date(x.replyBy).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' })) : castNames + ' have ' + (n ? n + ' ' : '') + 'questions for you') + '</h2><p>' + esc(x.title) + (by ? ' · reply by ' + esc(by) : '') + '</p>' +
        (n ? '<p class="d2-ivprog"><span class="bar"><i style="width:' + Math.round(100 * ans / n) + '%"></i></span> ' + ans + ' of ' + n + ' answered' + (sent ? ' · you can still change them' : '') + '</p>' : '') +
        (x.article ? '<a class="hub-btn" href="' + esc(x.article) + '">Read the article</a>' : '<a class="hub-btn" href="/interview">' + (sent ? 'See my answers' : ans ? 'Carry on answering' : 'Answer my questions') + '</a>') + '<p class="d2-ivprog" id="d2IvProg"></p><div class="d2-push" id="d2Push"></div></div></section>');
      window.pfrlPush?.mount(document.getElementById('d2Push'));
      // how many have answered (counts only; Mark, 1 Jan 2027)
      fetch('/p/interview-progress').then(r => r.ok ? r.json() : null).then(p => { const it = (p?.items || []).find(y => y.id === x.id), el = document.getElementById('d2IvProg');
        if (!it || !el || !it.fullTime.total) return; el.textContent = '📊 ' + it.fullTime.done + ' of ' + it.fullTime.total + ' full-time drivers have answered so far' + (it.reserves.total ? ', and ' + it.reserves.done + ' of ' + it.reserves.total + ' reserves.' : '.'); }).catch(() => {});
    });
  }
  function home() {
    setTimeout(interviewCard, 0);
    const nx = nextRace(), last = latestRace(), s = current;
    let myDriver = ''; try { myDriver = localStorage.getItem(myDriverKey) || ''; } catch { }
    const evName = r => esc(articleRaceNames?.[r.season + '-' + r.round] || r.event);
    const photos = (typeof racePhotos !== 'undefined' && racePhotos) || {};
    // Latest result strip: one still picture
    const stripHtml = ph => {
      const shots = [ph.hero]; // the top picture stays still; the Photo of the race card below flicks through the photos (Mark, 11 Dec 2026)
      return '<div class="d2-strip"' + (shots.length > 1 ? ' data-cycle' : '') + '>' + shots.map((x, i) => '<img' + (i ? ' class="d2-next" loading="lazy"' : ' class="on"') + ' src="' + esc(x.src) + '" alt="' + esc(x.alt || '') + '" data-credit="' + esc(x.credit || '') + '">').join('') +
        (ph.hero.credit ? '<small class="d2-credit">Photo: ' + esc(ph.hero.credit) + '</small>' : '') + '</div>';
    };
    if (!window.__pfrlStrip) window.__pfrlStrip = setInterval(() => {
      if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      for (const st of document.querySelectorAll('.d2-strip[data-cycle]')) {
        const imgs = [...st.querySelectorAll('img')], i = imgs.findIndex(x => x.classList.contains('on')), n = imgs[(i + 1) % imgs.length];
        if (!n.complete || !n.naturalWidth) { n.loading = 'eager'; continue; }
        imgs[i]?.classList.remove('on'); n.classList.add('on');
        const c = st.querySelector('.d2-credit'); if (c && n.dataset.credit) c.textContent = 'Photo: ' + n.dataset.credit;
      }
      // Photo of the race card: next photo every 5 seconds, with its caption, credit and count; a click opens the one showing
      for (const card of document.querySelectorAll('.d2-photo[data-cycle]')) {
        const imgs = [...card.querySelectorAll('img')], i = imgs.findIndex(x => x.classList.contains('on')), n = imgs[(i + 1) % imgs.length];
        if (!n.complete || !n.naturalWidth) { n.loading = 'eager'; continue; }
        imgs[i]?.classList.remove('on'); n.classList.add('on'); card.dataset.i = n.dataset.i;
        const cap = card.querySelector('.d2-capt'), cr = card.querySelector('.d2-cap small'), more = card.querySelector('.d2-more');
        const tab = card.querySelector('.d2-cap .d2-tab'); if (tab) { const first = imgs.indexOf(n) === 0; tab.textContent = first ? 'Photo of the race' : 'Race photos'; tab.classList.toggle('gold', first); } // only the featured photo is "Photo of the race" (Mark, 11 Dec)
        if (cap) cap.textContent = n.dataset.caption || ''; if (cr) cr.textContent = n.dataset.credit ? 'Photo: ' + n.dataset.credit : '';
        if (more) more.textContent = (Number(n.dataset.i) + 1) + ' / ' + card.dataset.count + ' · View all';
      }
    }, 5000);
    const bg = (src, pos) => src ? '<img class="d2-bg" src="' + esc(src) + '" alt=""' + (pos ? ' style="object-position:' + pos + '"' : '') + '>' : '';
    let lastCard = '';
    if (last) {
      const ph = photos[last.season + '-' + last.round] || {};
      const podium = raceRows(last).filter(r => fin(r) && r.position <= 3);
      lastCard = '<section class="hub-card d2-hero d2-result d2-rfold' + (rOpen() ? ' open' : '') + (ph.hero?.src ? ' has-photo' : '') + '">' + (ph.hero?.src ? stripHtml(ph) : '') + '<div class="d2-in">' +
        '<div class="d2-line"><span class="d2-tab o">Latest result</span><a class="d2-event" href="' + raceUrl(last) + '">' + tflag(last.event) + evName(last) + '</a>' + (last.provisional ? '<span class="d2-prov">Provisional</span>' : '') + '</div>' + ((w1 => w1 ? '<p class="d2-wk-next d2-res-next" style="--tc:' + colour(w1.team) + '">Winner: <b>' + esc(dn(w1.driver)) + '</b> · <span class="d2-tcname">' + esc(normTeam(w1.team)) + '</span></p>' : '')(podium.find(x => x.position === 1))) +
        '<ol class="d2-podium">' + podium.map(r => '<li style="--c:' + colour(r.team) + '"><b class="d2-p' + (r.position === 1 ? ' first' : '') + '">P' + r.position + '</b>' + flag(r.driver) + dLink(r.driver) + '<a class="d2-teamtxt" href="' + teamUrl(r.team, last.season) + '">' + esc(normTeam(r.team)) + '</a></li>').join('') + '</ol>' +
        (() => {
          const rows = raceRows(last), row = n => rows.find(x => x.driver === n);
          const poleRow = row(last.pole);
          const aw = [['Pole position', last.pole, poleRow && poleRow.qlap ? lapTime(poleRow.qlap) : ''], ['Driver of the Day', last.dotd || last.gameDotd], ['Cleanest driver', last.cleanest], ['Fastest lap', last.fastestLapDriver, last.fastestLap ? lapTime(last.fastestLap) : '']].filter(x => x[1] && row(x[1]));
          return aw.length ? '<ul class="d2-awards">' + aw.map(([k, n, t]) => { const r = row(n); return '<li style="--c:' + colour(r.team) + '"><small>' + k + '</small><span>' + flag(n) + dLink(n) + (t ? '<b>' + t + '</b>' : '') + '</span></li>'; }).join('') + '</ul>' : '';
        })() +
        (ph.hero?.src ? '' : restOfResult(raceRows(last))) /* the rest of the result fills the card beside Next race (Mark, 31 Dec 2026: if it leaves a gap, have the table) */ + '<div class="hub-actions"><a class="hub-btn primary" href="' + raceUrl(last) + '">Full result</a>' + ((lr => lr && lr.season === last.season && lr.round === last.round && Date.now() > Date.parse(lr.start) ? '<a class="hub-btn d2-lb-go" href="#lobby"><i></i>Cooldown room</a>' : '')(lobbyRace())) + articleLinks(last) + '</div></div>' +
        '</section>';
    }
    const big = t => { const ms = Date.parse(t) - Date.now(); if (ms <= 0) return '<b>Racing now</b>'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return d ? '<b>' + d + '</b><small>' + (d > 1 ? 'days' : 'day') + '</small><b class="o">' + h + '</b><small>hrs</small>' : '<b>' + h + '</b><small>hrs</small><b class="o">' + m + '</b><small>min</small>'; };
    const shortTime = t => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK';
    const nextCard = nx ? '<section class="hub-card d2-hero d2-next" data-href="' + circuitUrl(nx.event) + '" style="cursor:pointer">' /* the whole card opens the race (Mark, 31 Dec 2026) */ + bg(photos[nx.season + '-' + nx.round]?.cover?.src || 'assets/brand/streaks.jpg') + '<div class="d2-in">' +
      '<div class="d2-line"><span class="d2-tab p">Next race</span><a class="d2-event" href="' + circuitUrl(nx.event) + '">' + tflag(nx.event) + esc(nx.event) + '</a><span class="d2-count">' + big(nx.start) + '</span></div>' +
      '<div class="d2-sub">' + shortTime(nx.start) + (nx.round >= 90 ? ' · Pre-season ' + (nx.round - 90) : ' · Round ' + nx.round + (upcomingRaces.every(u => u.season !== nx.season || u.round <= nx.round) ? ' · Season finale' : '')) + '' /* no race length on Home (Mark, 1 Jan 2027: "50% not needed") */ + '</div>' +
      '<a href="' + circuitUrl(nx.event) + '" class="d2-map-link" aria-label="' + esc(nx.event) + ' track history"><img class="d2-map" src="assets/tracks/' + esc(nx.event.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '.png" alt="' + esc(nx.event) + ' track map" onerror="this.remove()"></a>' +
      // sign-ups from the Discord check-in (Mark, 14 Dec 2026: "a number of drivers signed up currently")
      (lobbyOpen(nx) ? '<div class="hub-actions"><a class="hub-btn primary d2-lb-go" href="#lobby"><i></i>Join the race lobby</a></div>' : '') +
      (articleLinks(nx) ? '<div class="hub-actions">' + articleLinks(nx) + '</div>' : nx.round > 90 ? '' /* no previews for pre-season races (Mark, 20 Dec 2026) */ : '' /* said once, in Latest articles (Mark, 1 Jan 2027) */) + '</div></section>'
      : champions() || '<section class="hub-card d2-hero d2-next">' + bg('assets/brand/streaks.jpg') + '<div class="d2-in"><div class="d2-line"><span class="d2-tab p">Next race</span></div><p class="muted">The next season\'s calendar is coming soon.</p></div></section>';
    // After the finale (Mark, 10 Dec): the champions, but only once every result of the season is official.
    // Level on points at the top: no champion is named here (the tie-break is the stewards' call).
    function champions() {
      if (!last) return '';
      const ss = last.season, rounds = DB.races.filter(r => r.season === ss);
      const finalRound = Math.max(...upcomingRaces.filter(u => u.season === ss).map(u => u.round), ...rounds.map(r => r.round));
      if (last.round !== finalRound) return '';
      const head = '<section class="hub-card d2-hero d2-next d2-champs">' + bg('assets/brand/streaks.jpg') + '<div class="d2-in"><div class="d2-line"><span class="d2-tab p">Season ' + ss + ' champions</span></div>';
      if (rounds.some(r => r.provisional)) return head + '<p class="muted">Season ' + ss + ' is complete. The champions are confirmed here once stewarding is final.</p></div></section>';
      const t = stable(ss), d1 = t.drivers[0], d2 = t.drivers[1], c1 = t.teams[0], c2 = t.teams[1];
      const one = (label, who, tie) => '<li style="--c:' + colour(who.team || who.name) + '"><small>' + label + '</small><span>' + (tie ? 'Level on points' : who.link) + '</span><b>' + who.points + ' pts</b></li>';
      const items = [];
      if (d1) items.push(one('Drivers\' champion', { team: d1.team, link: flag(d1.name) + dLink(d1.name), points: d1.points }, d2 && d2.points === d1.points));
      if (c1) items.push(one('Constructors\' champion', { name: c1.name, team: c1.name, link: '<a class="hub-driver" href="' + teamUrl(c1.name, ss) + '" style="color:' + colour(c1.name) + '">' + esc(normTeam(c1.name)) + '</a>', points: c1.points }, c2 && c2.points === c1.points));
      return head + '<ul class="d2-awards champs">' + items.join('') + '</ul><p class="muted">The next season\'s calendar is coming soon.</p></div></section>';
    }
    // owners, stewards and staff (Mark, 10 Dec): a league view instead of a driver
    const leagueView = () => { const R = typeof currentRoster !== 'undefined' ? currentRoster : [], ft = R.filter(r => r.role === 'full-time').length, res = R.filter(r => /reserve/.test(r.role)).length, com = R.filter(r => r.role === 'commentator').length, seats = typeof currentSeats !== 'undefined' ? currentSeats : 0;
      const st = (k, v, cls) => '<span class="d2-stat sm"><small>' + k + '</small><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></span>';
      return '<div class="hub-mine d2-league"><span class="d2-tab o">The league</span><strong>Season ' + current + ' line-up</strong>' + st('Full-time drivers', ft) + st('Reserves', res) + st('Full-time seats left', Math.max(0, seats - ft), seats - ft > 0 ? 'g' : '') + (com ? st('Commentators', com) : '') + '<small class="d2-league-note">From the Season ' + current + ' roster.</small><button class="hub-link-btn" data-forget>Change</button></div>'; };
    const mine = myDriver === '__league' ? leagueView() : myDriver && (driverNames.includes(myDriver) || rosterOf(myDriver)) ? (() => { // a new driver on the roster has a bar too (23 Dec 2026)
      const st = stable(s), i = st.drivers.findIndex(d => d.name === myDriver), d = st.drivers[i];
      const lr = DB.results.filter(r => r.driver === myDriver && r.round >= 1).sort((a, b) => b.season - a.season || b.round - a.round)[0];
      const lrace = lr && (DB.races.find(r => r.season === lr.season && r.round === lr.round) || lr);
      const ahead = d && st.drivers[i - 1], behind = d && st.drivers[i + 1];
      // the one closest fight: the driver ahead or behind, whichever is nearer (ahead wins a tie)
      const ga = ahead ? ahead.points - d.points : Infinity, gb = behind ? d.points - behind.points : Infinity;
      const fight = !d ? '' : ga <= gb && ahead ? '<span class="d2-stat fight"><small>Closest fight</small><b>' + (ga || '=') + '</b><em>' + (ga ? 'to ' : 'with ') + dLink(ahead.name) + ' · P' + i + '</em></span>'
        : behind ? '<span class="d2-stat fight"><small>Closest fight</small><b>' + (gb || '=') + '</b><em>' + (gb ? 'clear of ' : 'with ') + dLink(behind.name) + ' · P' + (i + 2) + '</em></span>' : '';
      const tc = d ? colour(d.team) : '', hex = tc.replace('#', ''), lum = hex.length === 6 ? (0.299 * parseInt(hex.slice(0, 2), 16) + 0.587 * parseInt(hex.slice(2, 4), 16) + 0.114 * parseInt(hex.slice(4, 6), 16)) : 0;
      // My driver bar, laid out the way a driver reads it (Mark, 11 Dec 2026): who I am, where I am in the championship,
      // how my last race went, the next race, and my season bests
      const num = window.pfrlNum ? window.pfrlNum(myDriver) : reg[myDriver]?.number;
      const lrRace = lr && lr.season === s ? lr : null, lrName = lrRace ? esc(articleRaceNames?.[s + '-' + lrRace.round] || lrRace.event) : '';
      const gain = lrRace && fin(lrRace) && Number.isFinite(lrRace.grid) ? lrRace.grid - lrRace.position : null;
      const gainTxt = gain == null ? '' : gain > 0 ? '<span class="up">▲' + gain + '</span>' : gain < 0 ? '<span class="down">▼' + (-gain) + '</span>' : '<span class="lvl">=</span>';
      const mineRows = DB.results.filter(r => r.driver === myDriver && r.season === s && r.round >= 1);
      const bestF = mineRows.filter(fin).sort((a, b) => a.position - b.position || b.round - a.round)[0], bestQ = mineRows.filter(r => Number.isFinite(r.qual)).sort((a, b) => a.qual - b.qual || b.round - a.round)[0];
      const rn = r => esc(articleRaceNames?.[s + '-' + r.round] || r.event);
      const pc = n => n <= 3 ? ' p' + n : '';
      const nxr = nextRace();
      const box = (href, k, v, sub, cls) => '<a class="d2-mb' + (cls ? ' ' + cls : '') + '" href="' + href + '"><small>' + k + '</small><b>' + v + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</a>';
      return '<div class="hub-mine d2-mybar"' + (tc ? ' style="--tc:' + tc + ';--tct:' + (lum > 140 ? '#050506' : '#fff') + '"' : '') + '>' +
        '<div class="d2-mb-id" data-href="' + driverUrl(myDriver) + '" style="cursor:pointer" onclick="if(!event.target.closest(\'a\'))location.href=this.dataset.href"><span class="d2-tab o">My driver</span><a href="' + STUDIO + '/gallery?driver=' + encodeURIComponent(studioId(myDriver)) + '" target="_blank" rel="noopener" class="d2-helm-link" aria-label="' + esc(dn(myDriver)) + '\'s helmets"><img class="d2-myhelmet" src="' + STUDIO + '/p/helmet/' + encodeURIComponent(studioId(myDriver)) + '?top" alt="' + esc(dn(myDriver)) + '\'s latest helmet" onerror="this.parentNode.remove()"></a>' +
        '<span class="d2-mb-who"><strong>' + flag(myDriver) + dLink(myDriver) + '</strong><span class="d2-mb-team">' + (d ? '<a style="--tc:' + colour(d.team) + '" href="' + teamUrl(d.team, s) + '">' + logo(d.team) + esc(d.reserve ? 'Reserve' : normTeam(d.team)) + '</a>' : (rt => rt ? (rt.team ? '<a style="--tc:' + colour(rt.team) + '" href="' + teamUrl(rt.team, s) + '">' + logo(rt.team) + esc(normTeam(rt.team)) + '</a>' : /reserve/.test(rt.role || '') ? 'Reserve' : 'Team after the draw') : '')(typeof currentRoster !== 'undefined' ? currentRoster.find(r => r.id.replace(/[^a-z0-9]/g, '') === String(myDriver).toLowerCase().replace(/[^a-z0-9]/g, '') || String(r.name).toLowerCase() === String(dn(myDriver)).toLowerCase()) : null)) + (num != null ? ' · #' + num : '') + '</span></span></div>' +
        (d ? box('#standings/' + s, 'Championship', 'P' + (i + 1), d.points + ' pts' + (ahead ? ' · ' + (ga ? ga + ' behind ' : 'level with ') + esc(dn(ahead.name)) : behind ? ' · ' + gb + ' ahead of ' + esc(dn(behind.name)) : ''), 'champ') : (() => { /* before Round 1: their own last-season finish, not the start date the Next race card shows (Mark, 1 Jan 2027) */ try { const nm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''); let se = s - 1, D = [], k = -1; /* their most recent season, not always last season: a reserve may have sat one out (Mark, 1 Jan 2027: Anxst raced S10) */ for (; se >= 1; se--) { try { D = stable(se).drivers; } catch { D = []; } k = D.findIndex(x => nm(x.name) === nm(myDriver) || nm(dn(x.name)) === nm(dn(myDriver))); if (k >= 0) break; }
          return k >= 0 ? box('#standings/' + se, 'Season ' + se + ' finish', 'P' + (k + 1), D[k].points + ' pts', 'champ') : box('#races/' + s, 'Season ' + s, 'First season', 'welcome!', 'champ'); } catch { return ''; } })()) + // a box of its own, so it can't run into the name (Mark, 30 Dec 2026)
        // your last five races as small blocks (Mark, 11 Dec 2026)
        (mineRows.length ? '<a class="d2-mb d2-form" href="' + driverUrl(myDriver) + '"><small>Form · last ' + Math.min(5, mineRows.length) + '</small><span class="d2-form-row">' + mineRows.slice().sort((a, b) => b.round - a.round).slice(0, 5).reverse().map(r => '<i class="' + (fin(r) ? (r.position <= 3 ? 'p' + r.position : r.points ? 'pts' : 'np') : 'dnf') + '" title="R' + r.round + ' ' + esc(articleRaceNames?.[s + '-' + r.round] || r.event) + '">' + (fin(r) ? r.position : esc(r.status)) + '</i>').join('') + '</span></a>' : '') +
        (!lrRace ? (setTimeout(() => fillMyPre(myDriver), 0), '<a class="d2-mb" id="d2MbPre" hidden><small></small><b></b><em></em></a>') : '') + /* before Round 1: the latest pre-season race (Mark, 31 Dec 2026) */
        (lrRace ? box(raceUrl(lrRace) + '" data-card="1', 'Last race · ' + lrName, fin(lrRace) ? 'P' + lrRace.position : esc(lrRace.status), (Number.isFinite(lrRace.grid) ? 'from P' + lrRace.grid + ' ' : '') + gainTxt + ' · ' + (lrRace.points ? '+' + lrRace.points : '0') + ' pts', fin(lrRace) ? pc(lrRace.position) : 'dnf') : '') +
        (bestF ? box('#race/' + s + '/' + bestF.round, 'Best finish', 'P' + bestF.position, rn(bestF), pc(bestF.position)) : '') +
        (bestQ ? box('#race/' + s + '/' + bestQ.round, 'Best quali', 'P' + bestQ.qual, rn(bestQ), bestQ.qual === 1 ? 'pole' : '') : '') +
        // your check-in for the next race, from the Discord bot (Mark, 31 Dec 2026: "optimise this")
        (nxr ? (setTimeout(() => fillMyCi(myDriver), 0), '<a class="d2-mb d2-mb-ci" id="d2MbCi" href="' + circuitUrl(nxr.event) + '"><small>Check-in</small><b>…</b><em></em></a>') : '') +
        // your awards and your interview, in the same card (Mark, 1 Jan 2027: one place for everything about you)
        (() => { const nm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''), isMe = n => n && (nm(n) === nm(myDriver) || nm(dn(n)) === nm(dn(myDriver)));
          const se = s; /* this season only: Your graphics starts at Season 13 (Mark, 1 Jan 2027) */
          const n = DB.races.filter(r => r.season === se && r.round >= 1 && r.round < 90).reduce((k, r) => k + [r.pole, r.dotd, r.gameDotd, r.cleanest, r.fastestLapDriver, r.mostOvertakes].filter(isMe).length + (raceRows(r).some(x => isMe(x.driver) && fin(x) && x.position === 1) ? 1 : 0), 0);
          setTimeout(() => (window.pfrlIv ??= fetch('/api/interview').then(r => r.ok ? r.json() : null).catch(() => null)).then(j => { const el = document.getElementById('d2MbIv'); if (!el) return; const open = (j?.items || []).filter(x => x.open), todo = open.filter(x => !x.sentAt);
            if (!open.length || !todo.length) return el.remove(); /* hidden once sent (Mark, 1 Jan 2027) */ el.querySelector('b').textContent = todo.length ? (todo[0].questions || []).length + ' questions' : 'Sent ✓'; el.querySelector('em').textContent = todo.length ? 'waiting for you' : 'thank you!'; if (todo.length) el.classList.add('no'); else el.classList.add('ok'); }), 0);
          return box('/my-graphics', 'Awards · Season ' + se, String(n), n ? 'see your cards' : 'none yet', '') + '<a class="d2-mb" id="d2MbIv" href="/interview"><small>Interview</small><b>…</b><em></em></a>'; })() +
        resNote(myDriver) +
        '' /* Next race is in its own card right below (Mark, 1 Jan 2027: no repeats on Home) */ +
        /* no My driver page link: each box opens its own page and the name row opens the driver page (Mark, 1 Jan 2027) */ '' /* notifications switch is on the More page (Mark, 1 Jan 2027) */ + '</div>';
    })() : '<div class="hub-pick d2-welcome"><span class="d2-tab o">Welcome</span><div class="d2-welcome-txt"><b>PFRL, Pure F1 Racing League</b><span>An F1 sim racing league on Discord, racing on Tuesday evenings. Results, standings and every driver\'s story are here.</span></div>' + joinBtn('primary') + '<a class="hub-btn d2-discord" href="' + STUDIO + '/stats' + (ONE_SITE ? '' : '?site=gh') + '">Sign in</a>' +
      (DEMO ? '<details class="d2-demo"><summary>Preview as a driver</summary>' + '<form id="hubPick" class="d2-demo-pick"><label for="hubPickSel">Demo only: pick a driver</label><select id="hubPickSel"><option value="">Choose…</option>' + pickable().map(n => '<option value="' + esc(n) + '">' + esc(dn(n)) + '</option>').join('') + '<option value="__league">League view</option></select><button class="hub-btn small primary">Save</button></form>' + '</details>' : '') + '</div>';
    const st = stable(s), scorers = st.drivers.filter(d => d.points > 0), lead = st.drivers[0]?.points || 0, tlead = st.teams[0]?.points || 0;
    const anyProv = st.drivers.some(d => d.prov);
    const drows = scorers.map((d, i) => '<div class="d2-row lgd' + (d.name === myDriver ? ' me' : '') + '" data-href="' + driverUrl(d.name) + '"><span class="d2-pos' + (i ? '' : ' g') + '">' + (i + 1) + '</span><span class="d2-lg"' + (d.leftPfrl ? ' title="Left PFRL"' : d.reserve ? ' title="Reserve"' : ' title="' + esc(normTeam(d.team)) + '"') + '>' + (d.leftPfrl ? '<b class="d2-rbox">L</b>' : d.reserve ? '<b class="d2-rbox">R</b>' : logo(d.team)) + '</span><i style="--c:' + (d.reserve || d.leftPfrl ? '#B2A8A0' : colour(d.team)) + '"></i><span class="d2-name">' + flag(d.name) + dLink(d.name) + '</span><span class="d2-gap"' + (i ? ' title="' + (scorers[i - 1].points - d.points) + ' points behind ' + esc(dn(scorers[i - 1].name)) + '"' : '') + '>' + (i ? (scorers[i - 1].points === d.points ? '=' : '−' + (scorers[i - 1].points - d.points)) : 'Leader') + '</span><b class="d2-pts">' + d.points + '</b></div>');
    const trows = st.teams.map((t, i) => '<div class="d2-row team lg" data-href="' + teamUrl(t.name, s) + '"><span class="d2-pos' + (i ? '' : ' g') + '">' + (i + 1) + '</span><span class="d2-lg">' + logo(t.name) + '</span><i style="--c:' + colour(t.name) + '"></i><span class="d2-name"><a class="hub-team" href="' + teamUrl(t.name, s) + '">' + esc(t.name) + '</a></span><span class="d2-bar"><i style="--c:' + colour(t.name) + ';width:' + (tlead ? Math.round(t.points / tlead * 100) : 0) + '%"></i></span><b class="d2-pts">' + t.points + '</b></div>');
    // photos of the latest race that has any (Mark, 16 Dec 2026: no empty space when the latest race has none yet)
    const withPhotos = [last, ...DB.races.slice().sort((a, b) => b.season - a.season || b.round - a.round)].find(r => r && photos[r.season + '-' + r.round]?.feature);
    const ph = withPhotos && photos[withPhotos.season + '-' + withPhotos.round]?.feature;
    const mkey = withPhotos ? withPhotos.season + '-' + withPhotos.round : last ? last.season + '-' + last.round : '', mcount = (photos[mkey]?.media || []).length;
    // Photo of the race (Mark, 11 Dec 2026): the featured photo first, then every other race photo, one every 5 seconds
    const media = photos[mkey]?.media || [], fi = ph ? media.findIndex(m => m.src === ph.src) : -1;
    const slides = ph ? [{ src: ph.src, alt: ph.alt, caption: ph.caption, credit: ph.credit, i: Math.max(0, fi) }, ...media.map((m, i) => ({ ...m, i })).filter(m => m.type === 'photo' && m.src && m.src !== ph.src).map(m => ({ src: m.src, alt: m.caption, caption: m.caption, credit: m.credit, i: m.i }))] : [];
    // Home picture card (Mark, 16 Dec 2026): the latest race's official graphics and race photos, shuffled, one every 5 seconds,
    // with a button for members to add their own. Graphics come from Race results (made there, they're put here by themselves).
    const shufPhotos = slides.map(x => ({ src: x.src, caption: x.caption || '', credit: x.credit || '', kind: 'photo', i: x.i }));
    const photoCard = '<section class="hub-card d2-photo d2-shuffle" id="d2Shuffle" role="button" tabindex="0" data-key="' + esc(mkey) + '" data-count="' + mcount + '" aria-label="Race graphics and photos"' + (shufPhotos.length ? '' : ' hidden') + '>' +
      shufPhotos.map((x, k) => '<img' + (k ? ' class="d2-next" loading="lazy"' : ' class="on"') + ' src="' + esc(x.src) + '" alt="" data-kind="photo" data-i="' + x.i + '" data-caption="' + esc(x.caption) + '" data-credit="' + esc(x.credit) + '">').join('') +
      (myDriver ? '<a class="d2-addphoto" href="/photos" onclick="event.stopPropagation()">+ Add your photo</a>' : '') +
      '<button type="button" class="d2-shuf-btn prev" aria-label="Previous picture">‹</button><button type="button" class="d2-shuf-btn next" aria-label="Next picture">›</button>' + /* flick through quicker (Mark, 31 Dec 2026) */
      '<div class="d2-cap"><span class="d2-tab gold">' + (shufPhotos.length ? 'Photo of the race' : 'Race graphics') + '</span><span class="d2-capt">' + esc(shufPhotos[0]?.caption || '') + '</span><small>' + (shufPhotos[0]?.credit ? 'Photo: ' + esc(shufPhotos[0].credit) : '') + '</small></div></section>';
    setTimeout(() => fillShuffle(last), 0);
    const latestArticles = DB.races.concat(upcomingRaces).filter(r => raceArticles[r.season + '-' + r.round]).sort((a, b) => b.season - a.season || b.round - a.round)
      .filter((r, i, a) => a.findIndex(x => x.season === r.season && x.round === r.round) === i).slice(0, 3);
    // one line on where the season is (Mark, 11 Dec 2026)
    const doneRounds = DB.races.filter(r => r.season === s && r.round >= 1).length, allRounds = Math.max(doneRounds, ...upcomingRaces.filter(u => u.season === s).map(u => u.round));
    // in plain words (Mark, 30 Dec 2026: "needs to be worded better")
    const longDay = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
    const firstR = upcomingRaces.filter(u => u.season === s && u.round >= 1 && u.round < 90).sort((a, b) => a.round - b.round)[0];
    const seasonLine = '<p class="d2-seasonline">' + (!doneRounds
      ? (nx && nx.round >= 90 ? 'Next: <b>pre-season ' + (nx.round - 90) + '</b> in ' + esc(nx.event) + ' on ' + longDay(nx.start) + '. ' : '') + (firstR ? '<b>Season ' + s + '</b> starts on ' + longDay(firstR.start) + ' in ' + esc(firstR.event) + ', ' + allRounds + ' rounds.' : '<b>Season ' + s + '</b>, ' + allRounds + ' rounds.')
      : '<b>Season ' + s + '</b>: ' + doneRounds + ' of ' + allRounds + ' rounds done.' + (nx ? ' ' + (nx.round === allRounds ? 'Final round' : 'Next') + ': ' + esc(nx.event) + ' on ' + longDay(nx.start) + '.' : '')) + '</p>';
    // dashboard strip (Mark, 1 Jan 2027: "home page could be more dashboard style"): four numbers at a glance, each opens its page
    const dash = (() => { try {
      const T = (href, k, v, sub) => '<a class="d2-dash-t" href="' + href + '"><small>' + k + '</small><b>' + v + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</a>';
      const cd = t => { const ms = Date.parse(t) - Date.now(); if (ms <= 0) return 'Racing now'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d ? d + 'd ' + h + 'h' : h + 'h ' + Math.floor(ms % 36e5 / 6e4) + 'm'; };
      const out = [];
      // a signed-in driver's own numbers (Mark, 1 Jan 2027: "they care about themselves, remember"); visitors get the league tiles below
      if (myDriver) return ''; // a driver's own numbers are all in the My driver card (Mark, 1 Jan 2027: Home felt unorganised)
      const mineShown = !!myDriver; // My driver already shows the next race and when the season starts: no repeats
      /* Next race and Season tiles dropped: the Next race card right below says both (Mark, 1 Jan 2027) */
      // (season tile removed)
      const lead = doneRounds ? stable(s).drivers[0] : null, prevC = !doneRounds ? (() => { try { return stable(s - 1).drivers[0]; } catch { return null; } })() : null;
      if (lead) out.push(T('#standings/' + s, 'Leader', flag(lead.name) + esc(dn(lead.name)), lead.points + ' pts'));
      else if (prevC) out.push(T('#standings/' + (s - 1), 'Reigning champion', flag(prevC.name) + esc(dn(prevC.name)), 'Season ' + (s - 1)));
      const w = last && raceRows(last).find(x => fin(x) && x.position === 1);
      if (w) out.push(T(raceUrl(last), last.round > 90 ? 'Pre-season winner' : 'Last winner', flag(w.driver) + esc(dn(w.driver)), tflag(last.event) + esc(last.event)));
      return '<div class="d2-dash">' + out.join('') + '</div>'; } catch { return ''; } })();
    setTimeout(() => fillWeek(nx), 0);
    return /* the season line is in the My driver bar and Next race card now (Mark, 31 Dec 2026) */ '<section class="hub-card d2-mine">' + mine + '</section>' /* under My driver: your own numbers first (Mark, 1 Jan 2027) */ + /* race cards above Your race week (Mark, 14 Dec 2026) */
      (setTimeout(() => preSeasonLatest(last), 0), '') + dash + '<div class="d2-top">' + lastCard + nextCard + '<div id="d2-yours"></div>' /* under Next race, so My driver runs straight into it (Mark, 1 Jan 2027) */ + '</div>' + '<div id="d2HomeStream">' + (window.pfrlLive && ONE_SITE && STREAM_CHANNEL ? streamCard('Live now: the PFRL stream') : '') + '</div>' + '<div id="d2-week"></div>' + (ONE_SITE ? (setTimeout(fillHotwHome, 0), '<div id="d2HotwHome" hidden></div>') : '') + (myDriver ? involved('home') : '') /* drivers only: visitors can't add photos, vote or make graphics */ + stakesPage(s, 'home') + /* Get involved high up, straight after the race cards (Mark, 12 Dec 2026) */
      // Championship (top 5 drivers, top 3 teams) beside Latest articles and the photo of the race (Mark, 31 Dec 2026)
      '<div class="d2-wide">' + /* Championship and Latest articles each full width (Mark, 31 Dec 2026) */
      '' /* the Championship card is gone from Home: Standings has its own tab (Mark, 1 Jan 2027) */ +
      '</div><div class="d2-wide">' + fcard('Latest articles', (latestArticles[0] ? '<p class="d2-wk-next">Newest: <b>' + esc(latestArticles[0].event) + '</b></p>' : '') + '<ul class="hub-list d2-artlist">' + (nx && nx.round < 90 && !raceArticles[nx.season + '-' + nx.round] ? '<li class="d2-art-soon"><a href="' + circuitUrl(nx.event) + '">' + tflag(nx.event) + esc(nx.event) + '<small>' + new Date(nx.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }) + '</small></a><span class="d2-soon">Preview coming ' + new Date(nx.start).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'Europe/London' }) + '</span></li>' : '') + latestArticles.map(r => '<li><a href="' + raceUrl(r) + '">' + tflag(r.event) + evName(r) + (r.date ? '<small>' + new Date(r.date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '</small>' : '') + '</a><span>' + articleLinks(r, true) + '</span></li>').join('') + '</ul>', '') + '</div>' + '</div>' + '<div class="d2-photo-wide">' + photoCard + '</div>'; /* the photo of the race full width: most are wide graphics (Mark, 31 Dec 2026) */
  }

  // Coming back from "Sign in with Discord" (Driver Studio /stats): #me/<studio id>/<name> or #me/none
  function signedIn(id, name) {
    const key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const hit = id && id !== 'none' && driverNames.find(n => n === name || dn(n) === name || key(n) === key(id) || key(dn(n)) === key(id) || key(dn(n)) === key(name));
    history.replaceState(null, '', location.pathname + location.search + '#home');
    if (hit) { try { localStorage.setItem(myDriverKey, hit); } catch { } return '<div class="notice d2-hello d2-hello-ok">Welcome, <b>' + esc(dn(hit)) + '</b>. Your season is now on the Home page on this device.</div>' + home(); }
    // Discord only (Mark, 10 Dec): not linked to a driver (owners, stewards, staff, new drivers) -> the league view
    // a new driver on the Season roster with no results yet gets their own Home too (Mark, 27 Dec 2026 overview: Krzyskrul saw the league view)
    const ro = id && id !== 'none' ? (rosterOf(name) || rosterOf(id)) : null;
    if (ro) { try { localStorage.setItem(myDriverKey, ro.name); } catch { } return '<div class="notice d2-hello d2-hello-ok">Welcome, <b>' + esc(ro.name) + '</b>. Your season is now on the Home page on this device.</div>' + home(); }
    if (id && id !== 'none') { try { localStorage.setItem(myDriverKey, '__league'); } catch { } return '<div class="notice d2-hello">Signed in. Your driver has no PFRL results yet, so Home shows the league view for now.</div>' + home(); }
    try { localStorage.setItem(myDriverKey, '__league'); } catch { }
    return '<div class="notice d2-hello">Signed in. Your Discord name didn\'t match a PFRL driver, so Home shows the league view. If you race in PFRL, ask an admin to link your account.</div>' + home();
    return '<div class="notice d2-hello">' + (id === 'none' ? 'Signed in, but your Discord account is not linked to a driver yet. Post your helmet in the Driver Studio and it will be.' : 'Signed in, but your driver has no PFRL results yet. Pick your driver below once you have raced.') + '</div>' + home();
  }

  // Every award for a race, as on Home: winner, pole (time), Driver of the Day, cleanest driver, fastest lap (time)
  function raceAwards(r, withWinner, mine) {
    const rows = raceRows(r), row = n => n && rows.find(x => x.driver === n || dn(x.driver) === n || x.driver.replace(/\d+$/, '') === n);
    const fastest = r.fastestLapDriver ? { driver: r.fastestLapDriver, bestlap: r.fastestLap } : rows.filter(x => Number.isFinite(x.bestlap) && x.bestlap > 0).sort((a, b) => a.bestlap - b.bestlap)[0];
    const win = rows.find(x => x.position === 1 && fin(x));
    const poleRow = row(r.pole);
    const aw = [withWinner && ['Winner', win?.driver], ['Pole', r.pole, poleRow && poleRow.qlap ? lapTime(poleRow.qlap) : ''], ['Driver of the Day', r.dotd || r.gameDotd], ['Cleanest driver', r.cleanest], ['Fastest lap', fastest?.driver, fastest?.bestlap ? lapTime(fastest.bestlap) : ''], ['Most overtakes', r.mostOvertakes]]
      .filter(x => x && x[1] && row(x[1]));
    return aw.length ? '<ul class="d2-awards sm">' + aw.map(([k, n, t]) => '<li style="--c:' + colour(row(n).team) + '"' + ' class="' + (k === 'Winner' ? 'win' : '') + (row(n).driver === mine ? ' me' : '') + '"><small>' + k + '</small><span>' + flag(row(n).driver) + dLink(row(n).driver) + (t ? '<b>' + t + '</b>' : '') + '</span></li>').join('') + '</ul>' : '';
  }
  // Calendar (Mark, 11 Dec): next race first, then the latest back to R1; the next race only once (no line at the top)
  function awardLine(r, mine) {
    const rows = raceRows(r), row = n => n && rows.find(x => x.driver === n || dn(x.driver) === n || x.driver.replace(/\d+$/, '') === n);
    const fastest = r.fastestLapDriver ? { driver: r.fastestLapDriver, bestlap: r.fastestLap } : rows.filter(x => Number.isFinite(x.bestlap) && x.bestlap > 0).sort((a, b) => a.bestlap - b.bestlap)[0];
    const win = rows.find(x => x.position === 1 && fin(x)), poleRow = row(r.pole);
    const items = [['Winner', win?.driver], ['Pole', r.pole, poleRow?.qlap ? lapTime(poleRow.qlap) : ''], ['DOTD', r.dotd || r.gameDotd], ['Cleanest', r.cleanest], ['Fastest lap', fastest?.driver, fastest?.bestlap ? lapTime(fastest.bestlap) : ''], ['Most overtakes', r.mostOvertakes]]
      .filter(x => x[1] && row(x[1])).map(([k, n, t]) => { const x = row(n); return '<span class="d2-al' + (k === 'Winner' ? ' win' : '') + (x.driver === mine ? ' me' : '') + '"><small>' + k + '</small>' + flag(x.driver) + '<a class="hub-driver" style="color:' + colour(x.team) + '" href="' + driverUrl(x.driver) + '">' + esc(dn(x.driver)) + '</a>' + (t ? '<b>' + t + '</b>' : '') + '</span>'; });
    return items.length ? '<div class="d2-alist">' + items.join('') + '</div>' : '';
  }
  function races(s) {
    if (s === 'all') return racesAll();
    s = Number(s) || current;
    let mine = ''; try { mine = localStorage.getItem(myDriverKey) || ''; } catch { }
    // pre-season races first, in date order (Mark, 20 Dec 2026)
    const list = roundsOf(s), up = [...(typeof preSeasonRaces !== 'undefined' ? preSeasonRaces.filter(u => Date.parse(u.start) > Date.now() - 3 * 3600e3) : []), ...upcomingRaces].filter(u => u.season === s && !list.some(r => r.round === u.round) && !DB.races.some(r => r.season === u.season && r.round === u.round)).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
    const name = r => esc(articleRaceNames?.[r.season + '-' + r.round] || r.event);
    // just the track; tap to see the awards, then on to the full result (Mark, 10 Dec)
    // Calendar rows (Mark, 11 Dec 2026): the winner on every row; your own result on the right; open for the podium and awards
    const finalRound = Math.max(...list.map(r => r.round), ...up.filter(u => u.round < 90).map(u => u.round));
    const yours = r => { if (!mine || !driverNames.includes(mine)) return ''; const x = raceRows(r).find(y => y.driver === mine); if (!x) return '<span class="d2-you none">Did not race</span>';
      const g = fin(x) && Number.isFinite(x.grid) && x.grid > 0 ? x.grid - x.position : null;
      return '<span class="d2-you' + (fin(x) && x.position <= 3 ? ' p' + x.position : fin(x) ? '' : ' dnf') + '"><small>You</small><b>' + (fin(x) ? 'P' + x.position : esc(x.status)) + '</b>' + (g == null ? '' : g > 0 ? '<span class="up">▲' + g + '</span>' : g < 0 ? '<span class="down">▼' + (-g) + '</span>' : '<span class="lvl">=</span>') + '</span>'; };
    const winner = r => { const w = raceRows(r).find(x => x.position === 1 && fin(x)); return w ? '<span class="d2-race-win"><span class="d2-nt" title="' + esc(normTeam(w.team)) + '">' + logo(normTeam(w.team)) + '<i style="--c:' + colour(w.team) + '"></i></span>' + flag(w.driver) + '<span>' + esc(dn(w.driver)) + '</span></span>' : ''; };
    const podium = r => '<ol class="d2-podium d2-cal-pod">' + raceRows(r).filter(x => fin(x) && x.position <= 3).sort((a, b) => a.position - b.position).map(x => '<li style="--c:' + colour(x.team) + '"><b class="d2-p">P' + x.position + '</b>' + flag(x.driver) + dLink(x.driver) + '<small>' + esc(normTeam(x.team)) + '</small></li>').join('') + '</ol>';
    const done = list.map(r => '<li><details class="d2-race"><summary class="d2-race-top"><span class="d2-rd">R' + r.round + '</span><span class="d2-race-name">' + tflag(r.event) + name(r) + '</span><span class="d2-wetslot">' + WET(r, 'quali') + WET(r, 'race') + prov(r.provisional) + '</span>' + (r.date ? '<small class="d2-cdate">' + ukDate(r.date) + '</small>' : '<small class="d2-cdate"></small>') + '<span class="d2-race-right">' + (mine ? yours(r) : '') + '</span><i class="d2-open"></i></summary>' + podium(r) + raceAwards(r, false, mine) + '<div class="hub-actions d2-race-act"><a class="hub-btn primary" href="' + raceUrl(r) + '">Full result</a>' + (mine && raceRows(r).some(y => y.driver === mine) ? '<a class="hub-btn" data-card="1" href="' + raceUrl(r) + '">My race card</a>' : '') + articleLinks(r, true) + '</div></details></li>');
    // only the next race shows the countdown and the preview time; the rest just say Upcoming (Mark, 20 Dec 2026)
    const next = up.map((u, i) => '<li class="d2-race upcoming d2-upli"' + (i ? '' : ' id="next"') + '><div class="d2-race-top"><span class="d2-rd">' + (u.round >= 90 ? 'PS' + (u.round - 90) : 'R' + u.round) + '</span><span class="d2-race-name">' + tflag(u.event) + esc(u.event) + '</span><small>' + ukTime(u.start) + '</small>' + (u.round === finalRound ? '<span class="d2-tag-td">Title decider</span>' : '') + '<span class="hub-art">' + articleLinks(u, true) + '</span></div><p class="d2-race-up' + (i ? '' : ' now') + '">' + (i ? '' /* no "Upcoming" under every race (Mark, 2 Jan 2027) */ : 'Next race · in ' + countdown(u.start).replace(/^in /, '')) + '</p></li>');
    const nx = up[0];
    return '<div class="hub-page-head"><h1>Calendar</h1>' + seasonChips('races', s, [['#races/all', 'Every circuit']]) + '</div>' +
      // the calendar graphic itself, made fresh from the results each visit, with the race names and winners as links (Mark, 30 Dec 2026);
      // the list stays as a fallback if the picture can't be drawn
      (ONE_SITE ? (setTimeout(() => calImage(s, list, up), 0), '<div id="calImg" class="d2-calimg" aria-busy="true"></div>') : '') +
      '<div id="calList"' + (ONE_SITE ? ' class="d2-callist-wide-hide"' : '') + '>' + card('Season ' + s, '<ol class="d2-racelist">' + next.join('') + done.slice().reverse().join('') + '</ol>' + (list.some(r => r.wet) ? '<p class="d2-note d2-wetkey">' + TYRE('quali') + ' Wet qualifying &nbsp; ' + TYRE('race') + ' Wet race</p>' : '')) + '</div>' +
      (setTimeout(() => fillPractice(s), 0), '<div id="pracBox"></div>');
  }
  // Calendar page: the season calendar graphic (the same as Graphics and posts makes) with links over it (Mark, 30 Dec 2026)
  let gfxLoad = null;
  const loadGfx = () => gfxLoad ||= new Promise((ok, no) => { if (window.PFRL_GRAPHICS) return ok(); const t = document.createElement('script'); t.src = '/graphics.js'; t.onload = ok; t.onerror = no; document.head.appendChild(t); });
  async function calImage(s, list, up) {
    const box = document.getElementById('calImg'); if (!box) return;
    const showList = () => { box.remove(); const l = document.getElementById('calList'); if (l) l.className = ''; };
    try {
      await loadGfx(); if (!window.PFRL_GRAPHICS?.calendar) return showList();
      const pr = await fetch('/data/practice-results.json').then(r => r.ok ? r.json() : null).catch(() => null);
      const day = iso => { const t = new Date(iso || ''), o = { timeZone: 'Europe/London' }; if (!iso || isNaN(t)) return ''; /* no date saved (Season 11): left blank (Mark, 31 Dec 2026) */ return t.toLocaleDateString('en-GB', { ...o, weekday: 'short' }) + ' ' + t.toLocaleDateString('en-GB', { ...o, day: 'numeric', month: 'short' }); };
      const win = rows => rows.find(x => x.position === 1 && fin(x));
      const pre = (typeof preSeasonRaces !== 'undefined' ? preSeasonRaces : []).filter(u => u.season === s).map(u => { const x = (pr?.races || []).find(q => q.race.season === s && q.race.round === u.round), w = x && win(x.results);
        return { round: 'PS' + (u.round - 90), event: u.event, date: day(u.start), winner: w ? dn(w.driver) : '', team: w ? normTeam(w.team) : '', color: w ? colour(w.team) : null, go: x ? '#race/' + s + '/' + u.round : circuitUrl(u.event), who: w && isDriver(w.driver) ? w.driver : null }; });
      const champ = [...list.map(r => { const w = win(raceRows(r)); return { round: r.round, event: articleRaceNames?.[r.season + '-' + r.round] || r.event, date: day(r.date ? r.date + 'T20:15:00Z' : (upcomingRaces.find(u => u.season === s && u.round === r.round)?.start || '')), winner: w ? dn(w.driver) : '', team: w ? normTeam(w.team) : '', color: w ? colour(w.team) : null, go: raceUrl(r), who: w?.driver }; }),
        ...up.filter(u => u.round < 90).map(u => ({ round: u.round, event: u.event, date: day(u.start), winner: '', team: '', color: null, go: circuitUrl(u.event) }))].sort((a, b) => a.round - b.round);
      const rows = [...pre.sort((a, b) => a.round.localeCompare(b.round)), ...champ]; if (!rows.length) return showList();
      const nR = champ.length, nP = pre.length, cv = document.createElement('canvas');
      await PFRL_GRAPHICS.calendar(cv, { season: s, rows, note: nR + (nR === 1 ? ' round' : ' rounds') + (nP ? ' + ' + nP + ' pre-season' : '') });
      const W = cv.width, H = cv.height, pc = (v, of) => (100 * v / of).toFixed(3) + '%', ev = cv._cols?.find(c => c.k === 'driver'), wc = cv._cols?.find(c => c.k === 'main');
      const links = (cv._rows || []).map((b, i) => { const r = rows[i]; if (!r) return '';
        return '<a class="d2-calhit" href="' + r.go + '" style="left:' + pc(ev ? ev.x : 210, W) + ';top:' + pc(b.y, H) + ';width:' + pc(ev?.w || 380, W) + ';height:' + pc(b.h, H) + '" aria-label="' + esc((typeof r.round === 'number' ? 'Round ' + r.round : 'Pre-season ' + r.round.slice(2)) + ': ' + r.event + (r.date ? ', ' + r.date : '')) + '"></a>' +
          (r.who ? '<a class="d2-calhit" href="' + driverUrl(r.who) + '" style="left:' + pc((wc ? wc.x : 1240) - 300, W) + ';top:' + pc(b.y, H) + ';width:' + pc(300, W) + ';height:' + pc(b.h, H) + '" aria-label="' + esc('Winner: ' + r.winner) + '"></a>' : ''); }).join('');
      box.innerHTML = '<img src="' + cv.toDataURL('image/png') + '" alt="Season ' + s + ' calendar">' + links; box.removeAttribute('aria-busy');
    } catch { showList(); }
  }
  // Practice races (Mark, 14 Dec 2026): recorded with their results, but no points and never in the standings,
  // stats or records. Kept apart, under the season's calendar.
  // the rest of the finishing order under the podium, so the result card isn't half empty (Mark, 22 Dec 2026: "too much gap here")
  function restOfResult(rows) {
    const fins = rows.filter(y => y.status === 'Finished' && y.position > 3).sort((a, b) => a.position - b.position), out = rows.filter(y => y.status !== 'Finished');
    const lead = Math.max(0, ...rows.filter(y => y.status === 'Finished').map(y => y.laps || 0));
    const li = (pos, y, extra) => '<li style="--c:' + colour(y.team) + '"><b>' + esc(String(pos)) + '</b>' + flag(y.driver) + dLink(y.driver) + '<small>' + esc(normTeam(y.team)) + '</small>' + (extra ? '<em>' + esc(extra) + '</em>' : '') + '</li>';
    return fins.length || out.length ? '<ol class="d2-rest">' + fins.map(y => li('P' + y.position, y, lead && y.laps && y.laps < lead ? '+' + (lead - y.laps) + ' lap' + (lead - y.laps > 1 ? 's' : '') : '')).join('') + out.map(y => li(y.status, y)).join('') + '</ol>' : '';
  }
  // Home: a pre-season race newer than the last championship round is the Latest result (Mark, 22 Dec 2026)
  async function preSeasonLatest(last) {
    const j = await fetch((ONE_SITE ? '' : STUDIO) + '/data/practice-results.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const x = (j?.races || []).filter(y => y.race?.date && y.results?.length).sort((a, b) => b.race.date.localeCompare(a.race.date))[0];
    const box = document.querySelector('.d2-top .d2-result'); if (!x || !box) return;
    if (last && last.date && x.race.date < last.date) return;
    const r = x.race, rows = x.results, row = n => rows.find(y => y.driver === n);
    const podium = rows.filter(y => y.status === 'Finished' && y.position <= 3).sort((a, b) => a.position - b.position);
    const poleRow = row(r.pole);
    const aw = [['Pole position', r.pole, poleRow && poleRow.qlap ? lapTime(poleRow.qlap) : ''], ['Driver of the Day', r.dotd || r.gameDotd], ['Cleanest driver', r.cleanest], ['Fastest lap', r.fastestLapDriver, r.fastestLap ? lapTime(r.fastestLap) : '']].filter(a => a[1] && row(a[1]));
    const html = '<section class="hub-card d2-hero d2-result d2-rfold' + (rOpen() ? ' open' : '') + '"><div class="d2-in">' +
      '<div class="d2-line"><span class="d2-tab o">Latest result</span><a class="d2-event" href="#race/' + r.season + '/' + r.round + '">' + tflag(r.event) + esc(r.event) + '</a><span class="d2-prov">Pre-season ' + (r.round - 90) + ' · no points</span></div>' + ((w1 => w1 ? '<p class="d2-wk-next d2-res-next" style="--tc:' + colour(w1.team) + '">Winner: <b>' + esc(dn(w1.driver)) + '</b> · <span class="d2-tcname">' + esc(normTeam(w1.team)) + '</span></p>' : '')(podium.find(x => x.position === 1))) +
      '<ol class="d2-podium">' + podium.map(y => '<li style="--c:' + colour(y.team) + '"><b class="d2-p' + (y.position === 1 ? ' first' : '') + '">P' + y.position + '</b>' + flag(y.driver) + dLink(y.driver) + '<span class="d2-teamtxt">' + esc(normTeam(y.team)) + '</span></li>').join('') + '</ol>' +
      (aw.length ? '<ul class="d2-awards">' + aw.map(([k, n, t]) => { const y = row(n); return '<li style="--c:' + colour(y.team) + '"><small>' + k + '</small><span>' + flag(n) + dLink(n) + (t ? '<b>' + t + '</b>' : '') + '</span></li>'; }).join('') + '</ul>' : '') +
      restOfResult(rows) + '<div class="hub-actions"><a class="hub-btn primary" href="#race/' + r.season + '/' + r.round + '">Full result</a></div></div></section>';
    box.outerHTML = html;
  }
  async function fillPractice(season) {
    const box = document.getElementById('pracBox'); if (!box) return;
    const j = await fetch((ONE_SITE ? '' : STUDIO) + '/data/practice-results.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const latest = Math.max(...DB.races.map(r => r.season)), list = (j?.races || []).filter(x => x.race.season === +season || (+season === latest && x.race.season === latest + 1)); /* the latest calendar also shows next season's pre-season practice */
    if (!list.length) return;
    const lapT = v => v ? Math.floor(v / 60) + ':' + (v % 60).toFixed(3).padStart(6, '0') : '';
    box.innerHTML = card('Pre-season races', '<p class="d2-note" style="margin-top:0">No points: not in the standings, stats or records.</p>' + list.map(x => {
      const rs = x.results.slice().sort((a, b) => (a.position || 99) - (b.position || 99));
      const when = x.race.date ? new Date(x.race.date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
      return '<details class="d2-prac" id="pre-ps' + (x.race.round - 90) + '"><summary><b>' + (x.race.season !== +season ? 'Season ' + x.race.season + ' ' : '') + 'Pre-season ' + (x.race.round - 90) + ' · ' + esc(x.race.event) + '</b>' + (when ? ' <small>' + when + '</small>' : '') + (rs[0]?.position === 1 ? ' <small>Won by ' + esc(dn(rs[0].driver)) + '</small>' : '') + '</summary>' +
        tbl('d2-pracres', ['Pos', 'Driver', 'Team', 'Best lap'], rs.map(y => '<tr><td class="pos">' + (y.status === 'Finished' ? y.position : esc(y.status)) + '</td><td>' + flag(y.driver) + esc(dn(y.driver)) + '</td><td>' + esc(normTeam(y.team)) + '</td><td class="n">' + lapT(y.bestlap) + '</td></tr>')) + '</details>';
    }).join(''));
  }
  // Calendar "All-time records" (Mark, 11 Dec 2026): every circuit in the same list as a season; tap one for every race held there
  function racesAll() {
    let mine = ''; try { mine = localStorage.getItem(myDriverKey) || ''; } catch { }
    const by = {};
    for (const r of DB.races.filter(x => x.round >= 1)) (by[r.event] ||= []).push(r);
    const list = Object.entries(by).map(([e, rs]) => ({ e, rs: rs.sort((a, b) => b.season - a.season || b.round - a.round) })).sort((a, b) => b.rs.length - a.rs.length || b.rs[0].season - a.rs[0].season || b.rs[0].round - a.rs[0].round);
    const rows = list.map(c => '<li><details class="d2-race"><summary class="d2-race-top"><span class="d2-rd">' + c.rs.length + '×</span><span class="d2-race-name">' + tflag(c.e) + esc(c.e) + '</span><small>last: Season ' + c.rs[0].season + ' R' + c.rs[0].round + '</small><i class="d2-open"></i></summary>' +
      c.rs.map(r => '<div class="d2-allrace"><a class="d2-allrace-h" href="' + raceUrl(r) + '">Season ' + r.season + ' · Round ' + r.round + '</a>' + WET(r, 'quali') + WET(r, 'race') + raceAwards(r, true, mine) + '</div>').join('') +
      '<div class="hub-actions d2-race-act"><a class="hub-btn primary" href="' + circuitUrl(c.e) + '">' + esc(c.e) + ' records</a></div></details></li>');
    // navigation (Mark, 11 Dec 2026): Calendar holds races and circuits; this tab is the circuits list
    return '<div class="hub-page-head"><h1>Calendar</h1>' + seasonChips('races', -1, [['#races/all', 'Every circuit']]).replace('href="#races/all"', 'href="#races/all" aria-current="page"') + '<p class="muted">Winners and records at every PFRL track. Pick one for its full history.</p></div>' +
      circuitsPage().replace(/^<div class="hub-page-head">[\s\S]*?<\/div>/, '');
  }
  const shortUk = t => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK';



  // a pre-season race's result page: the saved result is lent to the normal race page for a moment, so it looks the same,
  // then taken back out, so it never counts in the standings, stats or records
  async function preRace(season, round) {
    const box = document.getElementById('preRace'); if (!box) return;
    const j = await fetch((ONE_SITE ? '' : STUDIO) + '/data/practice-results.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const x = (j?.races || []).find(q => q.race.season === season && q.race.round === round);
    if (!x) { box.outerHTML = notFound('race'); return; }
    const rr = { ...x.race, entries: x.results.length }, rows = x.results.map(y => ({ ...y, season, round, event: rr.event }));
    DB.races.push(rr); DB.results.push(...rows);
    let html = ''; try { html = race(season, round) || ''; } finally { DB.races.splice(DB.races.indexOf(rr), 1); for (const y of rows) DB.results.splice(DB.results.indexOf(y), 1); }
    box.outerHTML = '<div class="notice">Pre-season ' + (round - 90) + ': no points, not in the standings or records.</div>' + html.replace(new RegExp('Round ' + round + '(?!\\d)', 'g'), 'Pre-season ' + (round - 90));
  }
  function race(season, round) {
    const r = DB.races.find(x => x.season === season && x.round === round);
    if (!r) return null; // upcoming rounds keep the older page
    const rows = raceRows(r), list = roundsOf(season), idx = list.findIndex(x => x.round === round);
    const prev = list[idx - 1], next = list[idx + 1];
    const poleRow = rows.find(x => x.driver === r.pole);
    const awards = [['Winner', r.winner], ['Pole', r.pole, poleRow && poleRow.qlap ? lapTime(poleRow.qlap) : ''], ['Fastest lap', r.fastestLapDriver, r.fastestLap ? lapTime(r.fastestLap) : ''], ['Driver of the Day', r.dotd || r.gameDotd], ['Most overtakes', r.mostOvertakes]].filter(x => x[1]);
    const nameFor = n => { const hit = rows.find(x => x.driver === n || dn(x.driver) === n || x.driver.replace(/\d+$/, '') === n); return hit ? hit.driver : n; };
    // classification and qualifying in the same rows as Home (Mark, 10 Dec)
    const rrow = (x, pos, mid, end, cls) => '<div class="d2-row ' + cls + '" data-href="' + driverUrl(x.driver) + '"><span class="d2-pos' + (pos === 1 ? ' g' : '') + '">' + (typeof pos === 'number' ? pos : esc(pos)) + '</span><i style="--c:' + colour(x.team) + '"></i><span class="d2-name">' + flag(x.driver) + dLink(x.driver) + '<small><a class="d2-teamtxt" href="' + teamUrl(x.team, season) + '">' + esc(normTeam(x.team)) + '</a></small></span><span class="d2-gap">' + mid + '</span><b class="d2-pts">' + end + '</b></div>';
    const cls = rows.map(x => {
      const gain = fin(x) && Number.isFinite(x.grid) ? x.grid - x.position : null;
      const arrow = gain == null ? '' : gain > 0 ? '<span class="up">▲' + gain + '</span>' : gain < 0 ? '<span class="down">▼' + (-gain) + '</span>' : '<span class="lvl">=</span>';
      return rrow(x, fin(x) ? x.position : x.status, '<em class="bl">' + lapTime(x.bestlap) + '</em>' + arrow, x.points ?? 0, 'rc' + (fin(x) && x.position <= 3 ? ' pod' + x.position : ''));
    });
    const quali = rows.filter(x => Number.isFinite(x.qual)).sort((a, b) => a.qual - b.qual);
    const best = quali.find(x => x.qlap)?.qlap;
    const qrows = quali.map(x => rrow(x, x.qual, '<b class="qt">' + lapTime(x.qlap) + '</b>', x.qlap && best && x.qlap !== best ? '+' + (x.qlap - best).toFixed(3) : '', 'rq' + (x.qual === 1 ? ' pole' : '')));
    return '<div class="hub-page-head"><div class="hub-crumbs"><a href="#races/' + season + '">Season ' + season + '</a> · ' + (round === 0 ? 'Pre-season race · no points' : 'Round ' + round) + '</div><h1>' + tflag(r.event) + gp(r.event, r) + prov(r.provisional) + '</h1><p class="muted">' + [ukDate(r.date), r.distance ? esc(r.distance) + ' race' : '', r.entries + ' entries', r.provisional ? 'Provisional result, subject to stewarding' : ''].filter(Boolean).join(' · ') + '</p>' +
      '<div class="hub-actions">' + articleLinks(r) + '<a class="hub-btn" href="' + circuitUrl(r.event) + '">' + esc(r.event) + ' history</a><a class="hub-btn" href="#standings/' + season + '">Season standings</a></div></div>' +
      '<div class="hub-awards">' + raceAwards(r, true) + '</div>' + WETS(r) +
      // qualifying in the left column, race in the right (Mark, 11 Dec 2026); stacked on phones
      '<div class="d2-pair">' + card('Qualifying', '<div class="d2-rows full">' + qrows.join('') + '</div>') +
      card('Race classification', '<div class="d2-rows full">' + cls.join('') + '</div>') + '</div>' +
      raceReportCard(r, rows) +
      /* My race card removed from race pages (Mark, 31 Dec 2026: "don't think we need these anymore") */
      mediaGrid(season + '-' + round) +
      '<nav class="hub-prevnext">' + (prev ? '<a href="' + raceUrl(prev) + '">← R' + prev.round + ' ' + esc(prev.event) + '</a>' : '<span></span>') + (next ? '<a href="' + raceUrl(next) + '">R' + next.round + ' ' + esc(next.event) + ' →</a>' : '') + '</nav>';
  }


  // Race report: Brad's PFRL Commentator extras, from Season 13 (Mark, 22 Dec 2026: "add all the new things")
  function raceReportCard(r, rows) {
    const has = rows.filter(x => x.paceMedian != null || x.lapsLed != null || Array.isArray(x.stints)); if (!has.length) return '';
    const TC = { Soft: '#FF3B3B', Medium: '#FFD400', Hard: '#F2F2F2', Intermediate: '#3DDC84', Wet: '#2F8CFF' }, rep = r.report || {};
    const laps = Math.max(1, ...rows.map(x => x.laps || 0), ...has.flatMap(x => (x.stints || []).map(y => y.to || 0)));
    const who = d => d ? '<a href="' + driverUrl(d) + '">' + esc(dn(d)) + '</a>' : '';
    const aw = [['Most laps led', rep.mostLapsLed, x => x.lapsLed + ' laps'], ['Best race pace', rep.bestPace, x => lapTime(x.paceMedian)], ['Most consistent', rep.mostConsistent, x => x.consistency + '/100'],
      ['Longest stint', rep.longestStint, x => x.longestStint + ' laps on ' + x.longestOn]].filter(([, d]) => d)
      .map(([k, d, f]) => { const x = rows.find(y => y.driver === d); return '<div class="rr-aw"><small>' + k + '</small><b>' + who(d) + '</b>' + (x ? '<span>' + esc(f(x)) + '</span>' : '') + '</div>'; }).join('');
    const bar = x => '<span class="rr-tyres" role="img" aria-label="' + esc((x.stints || []).map(y => y.compound + ' laps ' + y.from + ' to ' + y.to).join(', ')) + '">' + (x.stints || []).map(y => '<i title="' + esc(y.compound + ' L' + y.from + '–' + y.to) + '" style="left:' + ((y.from - 1) / laps * 100).toFixed(2) + '%;width:' + ((y.to - y.from + 1) / laps * 100).toFixed(2) + '%;background:' + (TC[y.compound] || '#888') + '"></i>').join('') + '</span>';
    const order = rows.slice().sort((a, b) => (a.position ?? 999) - (b.position ?? 999));
    return card('Race report', '<p class="tk-meta">From the PFRL Commentator race report. Race pace leaves out the start, pit laps, safety cars, contacts and off-track moments.</p>' +
      (aw ? '<div class="rr-aws">' + aw + '</div>' : '') +
      '<div class="hub-tablewrap"><table class="hub-table rr-table"><thead><tr><th>Driver</th><th>Laps led</th><th>Race pace</th><th>Consistency</th><th>Longest stint</th><th>Tyres</th></tr></thead><tbody>' +
      order.map(x => '<tr><td>' + who(x.driver) + '</td><td>' + (x.lapsLed ? x.lapsLed + (x.ledLaps ? ' <small class="muted">(' + esc(x.ledLaps) + ')</small>' : '') : '-') + '</td><td>' + (x.paceMedian != null ? lapTime(x.paceMedian) : '-') + '</td><td>' +
        (x.consistency != null ? x.consistency + '/100' : '-') + '</td><td>' + (x.longestStint ? x.longestStint + ' on ' + esc(x.longestOn || '') : '-') + '</td><td>' + (Array.isArray(x.stints) ? bar(x) : '-') + '</td></tr>').join('') + '</tbody></table></div>' +
      '<p class="rr-key">' + Object.entries(TC).map(([k, c]) => '<span><i style="background:' + c + '"></i>' + k + '</span>').join('') + '</p>');
  }

  // My Race card (from Brad's Race Hub, Mark 10 Dec: "i want all the good bits"): one driver's race as a picture to share
  function myRaceCard(r, rows, season, round, prevRace) {
    const saved = (() => { try { return localStorage.getItem(myDriverKey) || ''; } catch { return ''; } })();
    const pick = rows.some(x => x.driver === saved) ? saved : (rows.find(fin) || rows[0])?.driver;
    window.pfrlMyRaceData = { r, rows, season, round, prev: prevRace && prevRace.season === season ? prevRace.round : null };
    return card('My race card', '<div class="d2-mrc"><label class="d2-mrc-pick">Driver <select onchange="pfrlMyRace(this.value)">' +
      rows.map(x => '<option value="' + esc(x.driver) + '"' + (x.driver === pick ? ' selected' : '') + '>' + esc(dn(x.driver)) + '</option>').join('') +
      '</select></label><canvas id="d2-mrc" width="1200" height="675" data-driver="' + esc(pick) + '"></canvas>' +
      '<div class="hub-actions"><button type="button" class="hub-btn" onclick="pfrlMyRaceSave()">Download picture</button>' +
      (navigator.canShare ? '<button type="button" class="hub-btn" onclick="pfrlMyRaceShare()">Share</button>' : '') + '</div>' +
      '<p class="d2-note">Your race as a picture for Discord or social media.' + (r.provisional ? ' Points are provisional, pending stewarding.' : '') + '</p></div>');
  }
  const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const hexAlpha = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
  // [main colour, all the flag's colours] by country code: the same colours as the results graphics
  const RACE_COLOURS = { cn: ['#EE1C25', ['#EE1C25', '#FFDE00']], az: ['#00B5E2', ['#00B5E2', '#EF3340', '#509E2F']], us: ['#1B2F6E', ['#3C3B6E', '#FFFFFF', '#B22234']],
    au: ['#1B2F6E', ['#012169', '#FFFFFF', '#E4002B']], jp: ['#BC002D', ['#FFFFFF', '#BC002D']], sg: ['#EF3340', ['#EF3340', '#FFFFFF']], mc: ['#CE1126', ['#CE1126', '#FFFFFF']],
    gb: ['#1B2F6E', ['#012169', '#FFFFFF', '#C8102E']], it: ['#009246', ['#009246', '#FFFFFF', '#CE2B37']], be: ['#FDDA24', ['#2B2B2B', '#FDDA24', '#EF3340']],
    br: ['#009C3B', ['#009C3B', '#FFDF00', '#002776']], ae: ['#00732F', ['#00732F', '#FFFFFF', '#2B2B2B', '#FF0000']], qa: ['#8A1538', ['#8A1538', '#FFFFFF']],
    sa: ['#006C35', ['#006C35', '#FFFFFF']], bh: ['#CE1126', ['#CE1126', '#FFFFFF']], mx: ['#006847', ['#006847', '#FFFFFF', '#CE1126']], es: ['#F1BF00', ['#AA151B', '#F1BF00', '#AA151B']],
    nl: ['#21468B', ['#AE1C28', '#FFFFFF', '#21468B']], hu: ['#477050', ['#CE2939', '#FFFFFF', '#477050']], at: ['#EF3340', ['#EF3340', '#FFFFFF', '#EF3340']], ca: ['#FF0000', ['#FF0000', '#FFFFFF', '#FF0000']] };
  window.pfrlMyRace = async driverName => {
    const c = document.getElementById('d2-mrc'), D = window.pfrlMyRaceData; if (!c || !D) return;
    const name = driverName || c.dataset.driver; c.dataset.driver = name;
    const x = D.rows.find(y => y.driver === name); if (!x) return;
    const team = normTeam(x.team), tc = colour(team), g = c.getContext('2d');
    try { await Promise.all(['italic 900 10px "Exo 2"', 'italic 800 10px "Exo 2"', '700 10px "Exo 2"', '600 10px "Exo 2"'].map(f => document.fonts.load(f))); } catch { }
    const place = (s, through) => { if (through == null) return null; const i = stable(s, through).drivers.findIndex(d => d.name === name); return i < 0 ? null : i + 1; };
    const now = place(D.season, D.round), before = place(D.season, D.prev);
    const slug = team.toLowerCase().replace(/[^a-z0-9]+/g, '-'), country = countryOf(name), tcode = TRACK_FLAGS[D.r.event];
    const [bg, logo, tlogo, fl, tfl] = await Promise.all([img('assets/brand/streaks.jpg'), img('assets/pfrl-logo.png'), img('assets/teams/' + slug + '.png'), country ? img('assets/flags/' + country + '.png') : null, tcode ? img('assets/flags/' + tcode + '.png') : null]);
    if (c.dataset.driver !== name) return; // a newer pick is drawing
    const W = 1200, H = 675, F = (w, sz, it = true) => (it ? 'italic ' : '') + w + ' ' + sz + 'px "Exo 2", sans-serif';
    g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, W, H);
    if (bg) { g.globalAlpha = .22; g.drawImage(bg, 0, 0, W, H); g.globalAlpha = 1; }
    // the race's own colours, like the results graphics (Mark, 12 Dec 2026): a glow in the flag's main colour (red only where
    // the flag is mainly red) and a thin line in all the flag's colours
    const RC = RACE_COLOURS[tcode] || null;
    if (RC) { const glow = (x0, y0, r, a) => { const q = g.createRadialGradient(x0, y0, 0, x0, y0, r); q.addColorStop(0, hexAlpha(RC[0], a)); q.addColorStop(1, hexAlpha(RC[0], 0)); g.fillStyle = q; g.fillRect(0, 0, W, H); };
      glow(W, 0, 760, .5); glow(0, H, 520, .2);
      const ln = g.createLinearGradient(0, 0, W, 0); RC[1].forEach((col, i) => ln.addColorStop(RC[1].length > 1 ? i / (RC[1].length - 1) : 0, col)); g.fillStyle = ln; g.fillRect(0, H - 16, W, 6); }
    g.fillStyle = tc; g.fillRect(0, 0, 14, H);
    g.fillStyle = '#B6FF00'; g.fillRect(0, H - 10, W, 10);
    if (logo) g.drawImage(logo, 60, 44, 150, 150 * logo.height / logo.width);
    g.fillStyle = '#B6FF00'; g.font = F(900, 22); g.textAlign = 'right'; g.fillText('MY RACE', W - 60, 72);
    g.fillStyle = '#9a9aa4'; g.font = F(600, 22, false); const where = String((typeof articleRaceNames !== 'undefined' && articleRaceNames[D.season + '-' + D.round]) || D.r.event).toUpperCase() + ' · ' + ukDate(D.r.date).toUpperCase();
    g.fillText(where, W - 60, 104);
    if (tfl) g.drawImage(tfl, W - 60 - g.measureText(where).width - 40, 86, 28, 21);
    g.textAlign = 'left';
    // awards this driver won in this race, stacked on the right (Mark, 11 Dec 2026)
    const rr = D.r, rowOf = n => n && D.rows.find(y => y.driver === n || dn(y.driver) === n || y.driver.replace(/\d+$/, '') === n);
    const fastest = rr.fastestLapDriver ? { driver: rr.fastestLapDriver, bestlap: rr.fastestLap } : D.rows.filter(y => Number.isFinite(y.bestlap) && y.bestlap > 0).sort((p, q) => p.bestlap - q.bestlap)[0];
    const mine = n => rowOf(n)?.driver === name;
    const won = [mine(rr.pole) && ['POLE POSITION', x.qlap ? lapTime(x.qlap) : '', '#B99BFF'], mine(rr.dotd || rr.gameDotd) && ['DRIVER OF THE DAY', '', '#F5C542'],
      mine(rr.cleanest) && ['CLEANEST DRIVER', '', '#B6FF00'], mine(fastest?.driver) && ['FASTEST LAP', fastest.bestlap ? lapTime(fastest.bestlap) : '', '#B99BFF'],
      mine(rr.mostOvertakes) && ['MOST OVERTAKES', '', '#FF5F00']].filter(Boolean);
    won.forEach(([label, extra, col], i) => {
      const y = 150 + i * 46, txt = label + (extra ? '  ' + extra : ''); g.font = F(900, 19); const w = g.measureText(txt).width + 44;
      g.fillStyle = col; g.beginPath(); g.moveTo(W - 60 - w + 10, y); g.lineTo(W - 60, y); g.lineTo(W - 60 - 10, y + 34); g.lineTo(W - 60 - w, y + 34); g.closePath(); g.fill();
      g.fillStyle = '#050506'; g.textAlign = 'right'; g.fillText(txt, W - 60 - 22, y + 24); g.textAlign = 'left';
    });
    let awW = 0; won.forEach(([l, e]) => { g.font = F(900, 19); awW = Math.max(awW, g.measureText(l + (e ? '  ' + e : '')).width + 64); }); // keep the name clear of the awards
    let nx = 60; if (fl) { g.drawImage(fl, 60, 214, 44, 33); nx = 120; }
    g.fillStyle = '#fff'; g.font = F(900, 78); let nm = dn(name).toUpperCase(); while (g.measureText(nm).width > W - nx - 60 - (won.length > 1 ? awW : 0) && g.font) { g.font = F(900, parseInt(g.font.match(/(\d+)px/)[1]) - 4); }
    g.fillText(nm, nx, 254);
    let ty = 300; if (tlogo) { const h = 30, w = Math.min(90, h * tlogo.width / tlogo.height); g.drawImage(tlogo, 60, ty - 2, w, h); g.fillStyle = tc; g.fillRect(60 + w + 14, ty, 4, 26); g.fillStyle = '#e6e6ea'; g.font = F(700, 26, false); g.fillText(team, 60 + w + 30, ty + 24); }
    else { g.fillStyle = tc; g.fillRect(60, ty, 4, 26); g.fillStyle = '#e6e6ea'; g.font = F(700, 26, false); g.fillText(team, 78, ty + 24); }
    const finished = fin(x), stats = [['GRID', Number.isFinite(x.grid) ? 'P' + x.grid : '–'], ['FINISH', finished ? 'P' + x.position : String(x.status || '–').toUpperCase()],
      // CHANGE is places gained or lost in this race, grid to finish, shown straight after FINISH (Mark, 11 Dec 2026)
      ['CHANGE', finished && Number.isFinite(x.grid) ? (x.grid - x.position > 0 ? '▲' + (x.grid - x.position) : x.grid - x.position < 0 ? '▼' + (x.position - x.grid) : '=') : '–'],
      ['BEST LAP', x.bestlap ? lapTime(x.bestlap) : '–'], ['POINTS', String(x.points ?? 0)], ['CHAMPIONSHIP', now ? 'P' + now : '–']];
    const bw = (W - 120 - 5 * 16) / 6, by = 400, bh = 190;
    stats.forEach(([k, v], i) => {
      const bx = 60 + i * (bw + 16);
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(bx, by, bw, bh);
      g.fillStyle = i === 1 ? tc : '#2a2a30'; g.fillRect(bx, by, bw, 5);
      g.fillStyle = '#8a8a94'; g.font = F(800, 17); g.fillText(k, bx + 16, by + 46);
      const pod = finished && i === 1 && x.position <= 3 ? ['#F5C542', '#A9B6C6', '#D98A4B'][x.position - 1] : null;
      g.fillStyle = k === 'CHANGE' && /▲/.test(v) ? '#B6FF00' : k === 'CHANGE' && /▼/.test(v) ? '#FF4D4D' : i === 1 && !finished ? '#FF4D4D' : pod || '#fff';
      let sz = 56; g.font = F(900, sz); while (g.measureText(v).width > bw - 28 && sz > 20) { sz -= 2; g.font = F(900, sz); }
      g.fillText(v, bx + 16, by + 132);
    });
    g.fillStyle = '#6a6a74'; g.font = F(600, 18, false); g.fillText('Season ' + D.season + ' · Round ' + D.round + (D.r.provisional ? ' · provisional points' : '') + ' · PFRL Watson and PFRL-Lobster', 60, 640);
  };
  const mrcBlob = () => new Promise(ok => document.getElementById('d2-mrc').toBlob(ok, 'image/png'));
  const mrcName = () => { const D = window.pfrlMyRaceData, n = document.getElementById('d2-mrc').dataset.driver; return ('PFRL ' + D.r.event + ' ' + dn(n) + ' my race.png').replace(/[^\w .-]/g, ''); };
  window.pfrlMyRaceSave = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await mrcBlob()); a.download = mrcName(); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  window.pfrlMyRaceShare = async () => { const f = new File([await mrcBlob()], mrcName(), { type: 'image/png' }); try { if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'My race' }); else pfrlMyRaceSave(); } catch { } };

  // the season roster entry for a driver (number, team), matched by register name, display name, id or alias
  function rosterOf(name) { if (typeof currentRoster === 'undefined') return null; const k = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const keys = new Set([k(name), k(dn(name)), ...(reg[name]?.aliases || []).map(k)]); return currentRoster.find(e => keys.has(k(e.name)) || keys.has(k(e.id))) || null; }
  const rosterTeam = e => e?.team ? normTeam(String(e.team).replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())) : '';
  // pre-season races on a driver page (no points, kept out of the stats): filled in from the saved results
  async function fillPreSeason(name, id) { const el = document.getElementById(id);
    const j = await fetch((ONE_SITE ? '' : STUDIO) + '/data/practice-results.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const k = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''), mine = x => k(x) === k(name) || k(x) === k(dn(name));
    const rows = (j?.races || []).map(x => ({ r: x.race, me: (x.results || []).find(y => mine(y.driver)) })).filter(x => x.me).sort((a, b) => (b.r.date || '').localeCompare(a.r.date || ''));
    if (!rows.length) return;
    // pre-season races are like football friendlies (Mark, 28 Dec 2026): each one counts as an appearance (a start),
    // but wins, podiums and the rest are kept apart on their own line, and never in points, standings or records
    const pre = { Races: 0, Wins: 0, Podiums: 0, Poles: 0, 'Fastest laps': 0, DOTD: 0 };
    for (const { r, me } of rows) { if (me.status !== 'DNS') pre.Races++; if (me.status === 'Finished' && me.position === 1) pre.Wins++; if (me.status === 'Finished' && me.position <= 3) pre.Podiums++;
      if (mine(r.pole)) pre.Poles++; if (mine(r.fastestLapDriver)) pre['Fastest laps']++; if (mine(r.dotd || r.gameDotd)) pre.DOTD++; }
    const row = document.querySelector('.hub-statrow[data-pre]');
    if (row && !row.dataset.done && pre.Races) { row.dataset.done = '1'; row.hidden = false;
      const b = row.querySelector('[data-st="Starts"] b'); if (b) b.textContent = String((parseInt(b.textContent, 10) || 0) + pre.Races);
      row.insertAdjacentHTML('afterend', '<p class="muted small d2-prenote">Starts include ' + pre.Races + ' pre-season race' + (pre.Races === 1 ? '' : 's') + '.</p>' +
        '' /* pre-season tiles removed: mostly zeros (Mark, 1 Jan 2027) */); }
    if (!el) return;
    el.innerHTML = card('Pre-season races', '<p class="tk-meta">No points, and not in the standings or records. Each one counts as a start.</p><ul class="booth-list">' + rows.map(({ r, me }) => '<li>' + tflag(r.event) + '<b>Pre-season ' + (r.round - 90) + ' · ' + esc(r.event) + '</b>: ' + (me.status === 'Finished' ? 'P' + me.position : esc(me.status)) + (me.grid ? ' from P' + me.grid + ' on the grid' : '') + (me.team ? ' · ' + esc(normTeam(me.team)) : '') + '</li>').join('') + '</ul>'); el.hidden = false; }
  // pre-season races on team and circuit pages too (Mark, 31 Dec 2026: "the whole website updates everywhere"), kept apart like friendlies
  async function fillPreList(id, pick, title) { const j = await fetch((ONE_SITE ? '' : STUDIO) + '/data/practice-results.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const el = document.getElementById(id); if (!el) return;
    const rows = (j?.races || []).filter(x => pick(x)).sort((a, b) => (b.race.date || '').localeCompare(a.race.date || ''));
    if (!rows.length) return;
    el.innerHTML = card(title, '<p class="tk-meta">No points, and not in the standings or records.</p><ul class="booth-list">' + rows.map(x => { const r = x.race, w = (x.results || []).find(y => y.status === 'Finished' && y.position === 1);
      const mine = pick.rows ? pick.rows(x) : [];
      return '<li>' + tflag(r.event) + '<b><a href="#race/' + r.season + '/' + r.round + '">Pre-season ' + (r.round - 90) + ' · ' + esc(r.event) + '</a></b> · Season ' + r.season +
        (mine.length ? ': ' + mine.map(y => (isDriver(y.driver) ? dLink(y.driver) : esc(dn(y.driver))) + ' ' + (y.status === 'Finished' ? 'P' + y.position : esc(y.status))).join(', ') : w ? ': won by ' + (isDriver(w.driver) ? dLink(w.driver) : esc(dn(w.driver))) : '') + '</li>'; }).join('') + '</ul>'); }
  // a driver on the season roster with no PFRL results yet (Johny, SteveO…): a page instead of "not found" (23 Dec 2026)
  function newDriver(name) { const e = rosterOf(name); if (!e) return null;
    const team = rosterTeam(e), reserve = /reserve/.test(e.role || ''), u = (typeof upcomingRaces !== 'undefined' ? upcomingRaces : []).filter(x => x.season === current && x.round >= 1).sort((a, b) => a.round - b.round)[0];
    setTimeout(() => fillPreSeason(name, 'd2PreSeason'), 0);
    return '<div class="hub-page-head hub-driver-head" style="--c:' + (team ? colour(team) : 'var(--d2-edge)') + '"><img class="d2-head-helmet" src="' + STUDIO + '/p/helmet/' + encodeURIComponent(e.id) + '?top" alt="" onerror="this.remove()"><div class="hub-crumbs"><a href="#drivers">Drivers</a></div>' +
      '<h1>' + flag(name) + esc(dn(name) || e.name) + (e.number != null ? ' <span class="muted">#' + e.number + '</span>' : '') + '</h1>' +
      '<p class="muted">' + (team ? tLink(team, current) + ' · ' : reserve ? 'Reserve · ' : '') + 'Season ' + current + ' · New to PFRL</p>' +
      '<div class="hub-actions"><a class="hub-btn" href="' + STUDIO + '/gallery?driver=' + encodeURIComponent(e.id) + '" target="_blank" rel="noopener">Helmet ↗</a>' + driverLinks(name).replace('<div class="hub-actions d2-dlinks"', '<span class="d2-dlinks"').replace('</div>', '</span>') + '</div></div>' +
      '<div class="hub-statrow" data-pre hidden>' + ['Starts', 'Wins', 'Podiums', 'Poles', 'Fastest laps', 'DOTD'].map(k => '<div data-st="' + k + '"><small>' + k + '</small><b>0</b></div>').join('') + '</div>' +
      card('Season ' + current, '<p class="muted">No PFRL championship races yet.' + (u ? ' The first is ' + esc(u.event) + ', ' + shortUk(u.start) + '.' : '') + '</p>') +
      '<div id="d2PreSeason" hidden></div>'; }
  function driver(name, s) {
    // a link by display name, alias or gamertag (#driver/WOO13Y) opens the driver's own page, not "New to PFRL" (Mark, 24 Dec 2026)
    if (!driverNames.includes(name)) { const sq = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const hit = driverNames.find(x => [x, reg[x]?.display, ...(reg[x]?.aliases || []), ...(reg[x]?.gamertags || [])].some(n => n && sq(n) === sq(name)));
      if (!hit) return newDriver(name); name = hit; }
    const all = DB.results.filter(r => r.driver === name).sort((a, b) => b.season - a.season || b.round - a.round);
    const m = metrics(all.filter(x => x.round !== 0 || x.season === 12), DB.races.filter(x => x.round !== 0), name); // same totals as the full career page
    // seasons with a championship race; a Round 0 pre-season race alone doesn't make a season (Anxst opened on an empty Season 12, 23 Dec 2026)
    const mySeasons = [...new Set((all.some(r => r.round >= 1) ? all.filter(r => r.round >= 1) : all).map(r => r.season))].sort((a, b) => b - a);
    s = Number(s) || mySeasons[0];
    const st = stable(s), i = st.drivers.findIndex(d => d.name === name), sd = st.drivers[i];
    const team = sd?.team || normTeam(all[0]?.team);
    const seasonRows = all.filter(r => r.season === s && r.round >= 1).sort((a, b) => a.round - b.round);
    // results (Mark, 10 Dec): track flags, the team colour of that race, podium colours, and the race's awards won
    const me = n => n && (n === name || n === dn(name) || name.replace(/\d+$/, '') === n);
    const res = seasonRows.map(r => { const race = DB.races.find(x => x.season === r.season && x.round === r.round) || r; const gain = fin(r) && Number.isFinite(r.grid) ? r.grid - r.position : null;
      const rows = raceRows(race), fl = race.fastestLapDriver || rows.filter(x => Number.isFinite(x.bestlap) && x.bestlap > 0).sort((a, b) => a.bestlap - b.bestlap)[0]?.driver;
      const won = [[me(race.pole), 'Pole', 'pole'], [me(fl), 'Fastest lap', 'fl'], [me(race.dotd || race.gameDotd), 'DOTD', 'dotd'], [me(race.cleanest), 'Cleanest', 'clean'], [me(race.mostOvertakes), 'Most overtakes', 'ot']].filter(x => x[0]).map(x => '<i class="d2-won ' + x[2] + '">' + x[1] + '</i>').join('');
      const pc = fin(r) && r.position <= 3 ? ' p' + r.position : '';
      return '<tr style="--c:' + colour(r.team) + '"><td class="pos">R' + r.round + '</td><td>' + tflag(r.event) + rLink(race, esc(articleRaceNames?.[r.season + '-' + r.round] || r.event)) + prov(race.provisional) + (won ? '<span class="d2-wonrow">' + won + '</span>' : '') + '</td><td class="n">' + WET(race, 'quali') + (r.qual ?? '-') + '</td><td class="n fin' + pc + '">' + WET(race, 'race') + (fin(r) ? 'P' + r.position : '<span class="d2-dnf">' + esc(r.status) + '</span>') + '</td><td class="n ' + (gain > 0 ? 'up' : gain < 0 ? 'down' : '') + '">' + (gain == null ? '' : gain > 0 ? '▲' + gain : gain < 0 ? '▼' + (-gain) : '<span class="lvl">=</span>') + '</td><td class="n b">' + (r.points ?? 0) + '</td></tr>'; });
    const career = mySeasons.map(y => { const t = stable(y), k = t.drivers.findIndex(d => d.name === name), d = t.drivers[k]; const rr = all.filter(r => r.season === y && r.round >= 1);
      return '<tr><td><a href="' + driverUrl(name) + '/' + y + '">Season ' + y + '</a></td><td>' + (d ? tLink(d.team, y) : '-') + '</td><td class="n">' + rr.length + '</td><td class="n">' + (d?.wins ?? 0) + '</td><td class="n">' + rr.filter(r => fin(r) && r.position <= 3).length + '</td><td class="n b">' + (d?.points ?? 0) + '</td><td class="n">' + (d ? 'P' + (k + 1) : '-') + '</td></tr>'; });
    const stat = (k, v) => '<div data-st="' + k + '"><small>' + k + '</small><b>' + v + '</b></div>';
    // fastest laps and best championship finish (Mark, 11 Dec 2026)
    const fls = DB.races.filter(rc => rc.round >= 1).filter(rc => { const rows = raceRows(rc), f = rc.fastestLapDriver || rows.filter(x => x.bestlap > 0).sort((a, b) => a.bestlap - b.bestlap)[0]?.driver; return me(f); }).length;
    const bestChamp = Math.min(...mySeasons.map(y => stable(y).drivers.findIndex(d => d.name === name) + 1).filter(v => v > 0));
    // this season's team-mate battle
    const mateCard = (() => { const mine_ = seasonRows.filter(r => r.constructorEligible !== false); if (!mine_.length) return '';
      const by = {}; for (const r of mine_) for (const o of DB.results.filter(x => x.season === s && x.round === r.round && x.driver !== name && normTeam(x.team) === normTeam(r.team) && x.constructorEligible !== false)) { const b = by[o.driver] ||= { r: [0, 0], q: [0, 0], n: 0 }; b.n++; const a1 = fin(r) ? r.position : 99, b1 = fin(o) ? o.position : 99; if (!(a1 === 99 && b1 === 99)) a1 < b1 ? b.r[0]++ : b.r[1]++; if (Number.isFinite(r.qual) && Number.isFinite(o.qual)) r.qual < o.qual ? b.q[0]++ : b.q[1]++; }
      const mate = Object.entries(by).sort((a, b) => b[1].n - a[1].n)[0]; if (!mate) return '';
      const [mn, v] = mate, mp = stable(s).drivers.find(d => d.name === mn)?.points || 0;
      const row = (k, a1, b1) => '<div class="d2-mate-row"><small>' + k + '</small><b class="' + (a1 > b1 ? 'best' : '') + '">' + a1 + '</b><span>–</span><b class="' + (b1 > a1 ? 'best' : '') + '">' + b1 + '</b></div>'; /* purple = best (Mark, 1 Jan 2027) */
      return card('Team-mate battle · Season ' + s, '<div class="d2-mate-head">' + flag(name) + '<b>' + esc(dn(name)) + '</b><span>v</span>' + flag(mn) + dLink(mn) + '</div>' + row('Races', v.r[0], v.r[1]) + row('Qualifying', v.q[0], v.q[1]) + row('Points', sd?.points || 0, mp) + '<p class="d2-note">Races both drove for the team; the higher classified driver scores. Points are each driver\'s season total, so they can differ from Compare, which counts only races both drivers started.</p>'); })();
    return '<div class="hub-page-head hub-driver-head" style="--c:' + colour(team) + '"><img class="d2-head-helmet" src="' + STUDIO + '/p/helmet/' + encodeURIComponent(studioId(name)) + '?top" alt="" onerror="this.remove()"><div class="hub-crumbs"><a href="#drivers">Drivers</a></div><h1>' + flag(name) + esc(dn(name)) + (num(name) != null ? ' <span class="hub-num-big">#' + num(name) + '</span>' : '') + '</h1>' +
      ((e => { const t13 = rosterTeam(e); return e && s !== current && !DB.results.some(x => x.season === current && x.driver === name) ? '<p class="muted"><b>Season ' + current + ':</b> ' + (t13 ? tLink(t13, current) : /reserve/.test(e.role || '') ? 'Reserve' : /commentator/.test(e.role || '') ? 'Commentator' : 'on the roster') + '</p>' /* number is in the title (Mark, 1 Jan 2027) */ : ''; })(rosterOf(name))) + // this season's team before its first race (23 Dec 2026)
      '<p class="muted d2-lastline">' + (s !== current && DB.results.some(x => x.season === current) ? '' : '') + '<b>Season ' + s + ':</b> ' + (team ? tLink(team, s) + ' · ' : '') + (sd ? 'P' + (i + 1) + ' · ' + sd.points + ' pts' + prov(sd.prov) : '') + '</p>' +
      (setTimeout(() => fillPreSeason(name, 'd2PreSeason'), 0), '') +
      // helmet of the week wins (Mark, 14 Dec 2026), filled in from the members site
      (ONE_SITE ? (setTimeout(() => fillHotw(studioId(name)), 0), '<p class="d2-hotw-line" id="d2Hotw" hidden></p>') : '') +
      '<div class="hub-actions"><a class="hub-btn" href="#compare/' + encodeURIComponent(name) + '">Compare</a><a class="hub-btn" href="#achievements/' + encodeURIComponent(name) + '">Medals ' + ((m => m.got + '/' + m.total)(medalData(name))) + '</a>' + (team ? '<a class="hub-btn" href="' + teamUrl(team, s) + '">Team-mate</a>' : '') + '<a class="hub-btn" href="' + STUDIO + '/gallery?driver=' + encodeURIComponent(studioId(name)) + '" target="_blank" rel="noopener">Helmet ↗</a>' + driverLinks(name).replace('<div class="hub-actions d2-dlinks"', '<span class="d2-dlinks"').replace('</div>', '</span>') + '</div></div>' +
      (s === current || !DB.results.some(x => x.season === current) ? '<div id="d2PreSeason" hidden></div>' : '') +
      '<div class="hub-statrow" data-pre>' + stat('Starts', m.starts) + stat('Wins', m.wins) + stat('Podiums', m.podiums) + stat('Poles', m.poles) + stat('Fastest laps', fls) + stat('DOTD', m.dotd) + stat('Best season', bestChamp ? 'P' + bestChamp : '-') + stat('Career points', fmt(m.points)) + '</div>' +
      '<div class="hub-grid wide"><div>' + card('Season ' + s + ' results', (mySeasons.length > 1 ? chips(mySeasons.map(y => [driverUrl(name) + '/' + y, 'Season ' + y]), 'Season ' + s) : '') + tbl('hub-dres', ['Rd', 'Grand Prix', 'Qual', 'Finish', '+/−', 'Pts'], res.concat(seasonRows.length ? (() => { const adj = seasonAdjustmentFor(name, DB.results.filter(r => r.season === s)), raw = seasonRows.reduce((n, r) => n + (r.points || 0), 0); /* the same total as the standings (FreshOJ, 14 Dec 2026) */ return (adj ? ['<tr class="d2-adj"><td></td><td>Official standings adjustment</td><td></td><td></td><td></td><td class="n">' + (adj > 0 ? '+' : '−') + Math.abs(adj) + '</td></tr>'] : []).concat(['<tr class="d2-total"><td></td><td>Season ' + s + ' total</td><td></td><td></td><td></td><td class="n b">' + (raw + adj) + '</td></tr>']); })() : []))) + '</div>' +
      '<div>' + fcard('Career by season', tbl('hub-career', ['Season', 'Team', 'Starts', 'Wins', 'Podiums', 'Pts', 'Pos'], career)) + mateCard + '</div></div>' + careerExtras(name, s);
  }

  function standings(s, mode) {
    if (s === 'all') return recordsPage('career');
    s = Number(s) || current;
    let me_ = ''; try { me_ = localStorage.getItem(myDriverKey) || ''; } catch { }
    // a finished season: its champions at the top (Mark, 11 Dec 2026)
    const seasonOver = !upcomingRaces.some(u => u.season === s && !DB.races.some(r => r.season === s && r.round === u.round)) && DB.races.some(r => r.season === s && r.round >= 1) && s < current;
    const champs = seasonOver ? (() => { const t = stable(s), d1 = t.drivers[0], d2 = t.drivers[1], c1 = t.teams[0], c2 = t.teams[1];
      return card('Season ' + s + ' champions', '<div class="d2-champcards">' + (d1 ? '<div class="d2-champ" style="--c:' + colour(d1.team) + '"><small>Drivers\' champion</small><b>' + flag(d1.name) + dLink(d1.name) + '</b><span>' + logo(d1.team) + esc(normTeam(d1.team)) + ' · ' + d1.points + ' pts' + (d2 ? ' · won by ' + (d1.points - d2.points) + ' over ' + esc(dn(d2.name)) : '') + '</span></div>' : '') +
        (c1 ? '<div class="d2-champ" style="--c:' + colour(c1.name) + '"><small>Constructors\' champion</small><b>' + logo(c1.name) + '<a class="hub-team" href="' + teamUrl(c1.name, s) + '">' + esc(normTeam(c1.name)) + '</a></b><span>' + c1.points + ' pts' + (c2 ? ' · won by ' + (c1.points - c2.points) + ' over ' + esc(normTeam(c2.name)) : '') + '</span></div>' : '') + '</div>'); })() : '';
    const tools = '<div class="d2-standtools"><span class="d2-gapsw" role="group" aria-label="Gap to"><small>Gap to</small><button type="button" data-gap="ahead" aria-pressed="true">Car ahead</button><button type="button" data-gap="lead" aria-pressed="false">Leader</button></span>' + (me_ && stable(s).drivers.some(d => d.name === me_) ? '<button type="button" class="hub-btn d2-jumpme" onclick="document.querySelector(\'.hub-standings tr.me\')?.scrollIntoView({behavior:\'smooth\',block:\'center\'})">Jump to me</button>' : '') + '</div>';
    return '<div class="hub-page-head"><h1>Standings</h1>' + seasonChips('standings', s, [['#standings/all', 'All-time records']]) + '</div>' + champs + '<div class="d2-standpage"><div class="d2-stk">' + stakesPage(s, true) + '</div><div class="d2-tables">' +
      (!DB.races.some(r => r.season === s && r.round >= 1) ? card('Season ' + s, '<p class="muted">The championship starts with the first race' + (u => u ? ': ' + esc(u.event) + ', ' + shortUk(u.start) : '')(upcomingRaces.filter(u => u.season === s).sort((a, b) => a.round - b.round)[0]) + '.</p>') +
        // before Round 1 the standings graphics too, everyone on 0, drawn from the tables below (Mark, 31 Dec 2026)
        '' /* no standings graphic before Round 1: every row is 0 and the text is tiny (Mark, 1 Jan 2027) */ +
        '<div id="stList">' + preSeasonTables(s) + '</div>' : '') +
      // the latest standings graphics, the same as Graphics and posts makes, drawn fresh each visit, every driver and team clickable
      // (Mark, 31 Dec 2026); on a phone the tables stay under them, and they're the fallback if the pictures can't be drawn
      (!DB.races.some(r => r.season === s && r.round >= 1) ? '' : (ONE_SITE ? (setTimeout(() => standingsImages(s), 0), '<div id="stImgD" class="d2-calimg"></div><div id="stImgT" class="d2-calimg"></div>') : '') +
      '<div id="stList"' + (ONE_SITE ? ' class="d2-callist-wide-hide"' : '') + '>' + tools + '<div class="hub-grid wide">' + card('Drivers\' championship', standingsTable(s)) + card('Constructors\' championship', teamsTable(s)) + '</div><p class="muted small">+/− is places gained or lost since the round before.</p></div>' +
      (DB.races.some(r => r.season === s && r.provisional) ? '<p class="muted small">Includes provisional results, pending stewarding.</p>' : '') ) + '</div></div>'; // Points progression removed from Standings (Mark, 16 Dec 2026): a better championship progression feature comes separately
  }
  // Points progression lives on Standings now (Mark, 10 Dec)
  function progressCard(s, mode) {
    if (!DB.races.some(r => r.season === s && r.round >= 1)) return '';
    const box = legacy('#progress/' + s + (mode === 'teams' ? '/teams' : '')), panel = box.querySelector('.prog-wrap')?.closest('.panel'); if (!panel) return '';
    panel.querySelectorAll('.prog-toggle a').forEach(a => { const t = /\/teams$/.test(a.getAttribute('href')); a.setAttribute('href', '#standings/' + s + (t ? '/teams' : '/drivers')); });
    panel.querySelectorAll('.notice, .provisional-notice, :scope > p.muted').forEach(e => e.remove());
    return '<section class="hub-card d2-prog" id="progression"><div class="hub-card-head"><h2>Points progression</h2></div>' + panel.innerHTML + '</section>';
  }


  // Drivers and Teams (Mark, 10 Dec): compact tiles, two to a row on phone
  // Before a season's first race: the line-up from the roster (data/current.js), in team order once the draw is done
  function lineUp(s) {
    const R = (typeof currentRoster !== 'undefined' ? currentRoster : []).filter(r => r.role !== 'commentator');
    const key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''), nameOf = r => driverNames.find(n => key(n) === key(r.id) || key(dn(n)) === key(r.id)) || null;
    const order = r => r.team ? 0 : /reserve/.test(r.role) ? 2 : 1;
    const list = R.slice().sort((a, b) => order(a) - order(b) || String(a.team || '').localeCompare(String(b.team || '')) || (a.number ?? 99) - (b.number ?? 99));
    const nx = upcomingRaces.filter(u => u.season === s).sort((a, b) => a.round - b.round)[0];
    const tile = r => { const n = nameOf(r), team = r.team ? normTeam(r.team.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())) : '';
      return '<' + (n ? 'a href="' + driverUrl(n) + '"' : 'div') + ' class="d2-tile" style="--c:' + (team ? colour(team) : 'var(--d2-edge)') + '"><span class="d2-tile-num">' + (r.number ?? '') + '</span><b>' + ((n ? flag(n) : flag(r.name)) || cflag(r.country)) + (n ? esc(dn(n)) : esc(r.name)) + '</b><small' + (team ? '' : ' class="tbc"') + '>' + (team ? esc(team) : /reserve/.test(r.role) ? 'Reserve' : 'Team after the draw') + '</small>' + (n ? '' : '<em>New to PFRL</em>') + '</' + (n ? 'a' : 'div') + '>'; };
    // two by two, one team per pair, in last season's constructors' order; an empty seat stays as a gap (Mark, 25 Dec 2026)
    const tName = r => normTeam(String(r.team).replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()));
    const lastT = (() => { try { return stable(s - 1).teams.map(t => normTeam(t.name)); } catch { return []; } })();
    const lastD = (() => { try { return stable(s - 1).drivers.map(d => d.name); } catch { return []; } })();
    const by = {}; list.filter(r => r.team).forEach(r => (by[tName(r)] ??= []).push(r));
    const rank = t => { const i = lastT.indexOf(t); return i < 0 ? 99 : i; };
    const dRank = r => { const n = nameOf(r), i = n ? lastD.indexOf(n) : -1; return i < 0 ? 99 : i; };
    const teams = Object.keys(by).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    // an empty seat says so (Mark, 1 Jan 2027: the empty box looked like something was missing)
    const gap = t => '<div class="d2-tile d2-tile-gap" style="--c:' + colour(t) + '"><b>Free seat</b><span>' + esc(normTeam(t)) + '</span></div>';
    const paired = teams.map(t => { const ds = by[t].sort((a, b) => dRank(a) - dRank(b) || (a.number ?? 99) - (b.number ?? 99)).map(tile); while (ds.length % 2) ds.push(gap(t)); return ds.join(''); }).join('');
    const rest = list.filter(r => !r.team);
    return '<div class="hub-page-head"><h1>Drivers</h1>' + seasonChips('drivers', s) + '<div class="hub-actions"><a class="hub-btn" href="#compare">Compare two drivers</a></div><p class="muted">Season ' + s + ' line-up' + (nx ? ' · starts ' + shortUk(nx.start) + ' in ' + esc(nx.event) : '') + '</p></div>' +
      // the season line-up graphic, made fresh from the roster each visit, with every team and driver clickable (Mark, 30 Dec 2026);
      // on a phone the tiles stay under it, and they're the fallback if the picture can't be drawn
      (ONE_SITE ? (setTimeout(() => lineupImage(s, list, lastT, dRank, nameOf), 0), '<div id="luImg" class="d2-calimg" aria-busy="true"></div>') : '') +
      '<div id="luList"' + (ONE_SITE ? ' class="d2-callist-wide-hide"' : '') + '><div class="d2-tiles pairs">' + paired + '</div>' + (rest.length ? '<div class="d2-tiles pairs" style="margin-top:14px">' + rest.map(tile).join('') + '</div>' : '') + '</div>';
  }
  async function standingsImages(s, pre) {
    const bD = document.getElementById('stImgD'), bT = document.getElementById('stImgT'); if (!bD || !bT) return;
    const fallback = () => { bD.remove(); bT.remove(); const l = document.getElementById('stList'); if (l) l.className = ''; };
    try {
      await loadGfx(); if (!window.PFRL_GRAPHICS?.driverStandings) return fallback();
      if (pre) { // before Round 1: the rows of the tables on the page, everyone on 0
        const tabs = [...document.querySelectorAll('#stList table.hub-standings')]; if (tabs.length < 2) return fallback();
        const txt = el => (el?.innerText || '').trim(), hrefOf = el => el?.querySelector('a')?.getAttribute('href') || null;
        const rowsD = [...tabs[0].querySelectorAll('tbody tr')].map((tr, i) => { const td = tr.children, team = txt(td[2]) || 'Reserve', nat = (/flags\/([a-z-]+)\.png/.exec(td[1].innerHTML) || [])[1] || '';
          return { pos: '–', driver: txt(td[1]), nat, team, color: team === 'Reserve' ? '#8a8a94' : colour(team), points: 0, _href: hrefOf(td[1]), _team: team === 'Reserve' ? null : hrefOf(td[2]) }; });
        const rowsT = [...tabs[1].querySelectorAll('tbody tr')].map((tr, i) => { const td = tr.children; return { pos: '–', team: txt(td[1]), color: colour(txt(td[1])), points: 0, _href: hrefOf(td[1]), split: [] }; });
        const base = { season: s, round: 0, title: 'Season ' + s, note: 'Before round 1', final: true, noRound: true, noPanel: true };
        const draw = async (box, fn, d, rows, linkCols) => { const cv = document.createElement('canvas'); await fn(cv, d); const W = cv.width, H = cv.height, pc = (v, of) => (100 * v / of).toFixed(3) + '%', cols = cv._cols || [], hits = [];
          (cv._rows || []).forEach((b, i) => { const r = rows[i]; if (!r) return; for (const [k, href, w0] of linkCols(r)) { const c = cols.find(x => x.k === k); if (!c || !href) continue; const w = c.w || w0;
            hits.push('<a class="d2-calhit" href="' + href + '" style="left:' + pc(c.align === 'right' ? c.x - w : c.x, W) + ';top:' + pc(b.y, H) + ';width:' + pc(w, W) + ';height:' + pc(b.h, H) + '" aria-label="' + esc(k === 'team' ? r.team : (r.driver || r.team)) + '"></a>'); } });
          box.innerHTML = '<img src="' + cv.toDataURL('image/png') + '" alt="">' + hits.join(''); };
        await draw(bD, PFRL_GRAPHICS.driverStandings, { ...base, rows: rowsD }, rowsD, r => [['driver', r._href, 450], ['team', r._team, 380]]);
        await draw(bT, PFRL_GRAPHICS.constructorStandings, { ...base, rows: rowsT }, rowsT, r => [['team', r._href, 440]]);
        return; }
      const races = roundsOf(s).filter(r => r.round < 90), last = races[races.length - 1]; if (!last) return fallback();
      const st = stable(s), before = races.length > 1 ? stable(s, races[races.length - 2].round) : null;
      const res = DB.results.filter(r => r.season === s && r.round >= 1 && r.round < 90);
      const cell = (n, rd) => { const y = res.find(z => z.round === rd && z.driver === n); if (!y || y.status === 'DNS') return ''; if (y.status === 'DNF' || y.status === 'DSQ') return y.status; return String(+y.points || 0); };
      const posIn = (n, rd) => { const y = res.find(z => z.round === rd && z.driver === n); return y && fin(y) ? y.position : null; };
      const D = st.drivers.filter(d => d.points > 0), top = D[0]?.points || 0;
      const rowsD = D.map((d, i) => { const team = d.leftPfrl ? 'Left PFRL' : d.reserve ? 'Reserve' : normTeam(d.team), bi = before ? before.drivers.findIndex(x => x.name === d.name) : -1;
        return { pos: String(i + 1), driver: dn(d.name), nat: reg[d.name]?.country || (typeof rosterCountry === 'function' ? rosterCountry(d.name) : '') || '', team, color: d.reserve || d.leftPfrl ? '#8a8a94' : colour(d.team), points: d.points,
          byRound: races.map(r => cell(d.name, r.round)), byPos: races.map(r => posIn(d.name, r.round)), chg: before ? (bi < 0 ? null : bi - i) : undefined, gap: top - d.points, _href: driverUrl(d.name), _team: d.reserve || d.leftPfrl ? null : teamUrl(d.team, s) }; });
      const rowsT = st.teams.map((t, i) => ({ pos: String(i + 1), team: normTeam(t.name), color: colour(t.name), points: t.points, _href: teamUrl(t.name, s),
        split: [...t.drivers].map(n => [dn(n), res.filter(y => y.driver === n && normTeam(y.team) === normTeam(t.name) && y.constructorEligible !== false).reduce((a, y) => a + (+y.points || 0), 0)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]) }));
      const base = { season: s, round: last.round, event: last.event, title: (articleRaceNames?.[s + '-' + last.round] || last.event) + ' Grand Prix', final: !races.some(r => r.provisional) };
      const draw = async (box, fn, d, rows, linkCols) => { const cv = document.createElement('canvas'); await fn(cv, d); const W = cv.width, H = cv.height, pc = (v, of) => (100 * v / of).toFixed(3) + '%';
        const cols = cv._cols || [], hits = [];
        (cv._rows || []).forEach((b, i) => { const r = rows[i]; if (!r) return; for (const [k, href, w0] of linkCols(r)) { const c = cols.find(x => x.k === k); if (!c || !href) continue; const w = c.w || w0;
          hits.push('<a class="d2-calhit" href="' + href + '" style="left:' + pc(c.align === 'right' ? c.x - w : c.x, W) + ';top:' + pc(b.y, H) + ';width:' + pc(w, W) + ';height:' + pc(b.h, H) + '" aria-label="' + esc(k === 'team' ? r.team : (r.driver || r.team)) + '"></a>'); } });
        box.innerHTML = '<img src="' + cv.toDataURL('image/png') + '" alt="">' + hits.join(''); };
      await draw(bD, PFRL_GRAPHICS.driverStandings, { ...base, races: races.map(r => ({ round: r.round, event: r.event })), rows: rowsD }, rowsD, r => [['driver', r._href, 370], ['team', r._team, 230]]);
      await draw(bT, PFRL_GRAPHICS.constructorStandings, { ...base, rows: rowsT }, rowsT, r => [['team', r._href, 440]]);
    } catch (e) { fallback(); }
  }
  async function lineupImage(s, list, lastT, dRank, nameOf) {
    const box = document.getElementById('luImg'); if (!box) return;
    const fallback = () => { box.remove(); const l = document.getElementById('luList'); if (l) l.className = ''; };
    try {
      await loadGfx(); if (!window.PFRL_GRAPHICS?.lineupAll) return fallback();
      const tj = await fetch('/data/seasons/' + s + '/teams.json').then(r => r.ok ? r.json() : null).catch(() => null); if (!tj?.teams) return fallback();
      const sqT = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''), rank = t => { const i = lastT.findIndex(n => sqT(n) === sqT(t.name)); return i < 0 ? 99 : i; };
      const who = r => nameOf(r) || r.name, D = r => ({ name: dn(who(r)) || r.name, number: r.number, nat: r.country || reg[who(r)]?.country || '', href: driverUrl(who(r)) });
      const teams = tj.teams.filter(t => t.id !== 'tbc').map(t => ({ id: t.id, name: t.name, color: t.chart, logo: t.logo ? '/' + t.logo : null, href: teamUrl(t.name, s),
        livery: t.livery ? [t.livery.primary, t.livery.accent || t.livery.secondary, t.livery.secondary] : null,
        drivers: list.filter(r => r.team && sqT(String(r.team)) === sqT(t.id) || sqT(normTeam(String(r.team || ''))) === sqT(t.name)).sort((a, b) => dRank(a) - dRank(b) || (a.number ?? 99) - (b.number ?? 99)).map(D) })).sort((a, b) => rank(a) - rank(b));
      const rsv = list.filter(r => !r.team).sort((a, b) => (a.number ?? 999) - (b.number ?? 999)).map(D);
      if (rsv.length && teams.length < 12) teams.push({ name: 'Reserves', color: '#B2A8A0', logo: null, reserve: true, drivers: rsv });
      const cv = document.createElement('canvas'); await PFRL_GRAPHICS.lineupAll(cv, { season: s, teams, subtitle: 'F1 26', footer: '' });
      const W = cv.width, H = cv.height, pc = (v, of) => (100 * v / of).toFixed(3) + '%';
      box.innerHTML = '<img src="' + cv.toDataURL('image/png') + '" alt="Season ' + s + ' line-up">' + (cv._hits || []).map(h => '<a class="d2-calhit" href="' + h.href + '" style="left:' + pc(h.x, W) + ';top:' + pc(h.y, H) + ';width:' + pc(h.w, W) + ';height:' + pc(h.h, H) + '" aria-label="' + esc(h.label) + '"></a>').join('');
      box.removeAttribute('aria-busy');
    } catch { fallback(); }
  }
  // ---------- PFRL Paddock articles written by the site (Mark, 31 Dec 2026: "it needs to be automatic, 100%") ----------
  // A race preview from the facts on this site and the drivers' interview answers, word for word. It publishes itself at
  // 17:00 UK on race day; admins see the draft before then. Only confirmed facts: nothing about anyone not answering.
  function article(s, rd, kind) {
    const id = 's' + s + 'r' + rd + '-' + kind;
    setTimeout(() => fillArticle(s, rd, kind, id), 0);
    return '<div id="artBox" class="d2-story" aria-busy="true"><p class="muted">Loading the article…</p></div>';
  }
  async function fillArticle(s, rd, kind, id) {
    const box = document.getElementById('artBox'); if (!box) return;
    const j = await fetch('/p/article?id=' + id, { credentials: 'same-origin' }).then(async r => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) })).catch(() => ({ ok: false }));
    const race = (typeof upcomingRaces !== 'undefined' ? upcomingRaces : []).find(u => u.season === s && u.round === rd) || DB.races.find(r => r.season === s && r.round === rd);
    if (!race) { box.innerHTML = notFound('article'); return; }
    const when = t => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
    if (!j.ok) { box.removeAttribute('aria-busy'); box.innerHTML = card('Season ' + s + ' Round ' + rd + ' ' + kind, '<p class="muted">' + (j.publishAt ? 'This ' + kind + ' goes up on ' + esc(when(j.publishAt)) + ' UK.' : 'This article isn’t here.') + '</p>'); return; }
    const ed = n => (n === 'Frobo' ? 'Frobby' : n); // editorial names (Articles chat, 16 Dec 2026)
    if (kind === 'review') return fillReview(box, j, s, rd, race, when, ed);
    const dL = n => isDriver(n) ? '<a href="' + driverUrl(n) + '">' + esc(ed(dn(n))) + '</a>' : esc(ed(dn(n)));
    const R = (typeof currentRoster !== 'undefined' ? currentRoster : []).filter(r => r.role !== 'commentator');
    const key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''), nameOf = r => driverNames.find(n => key(n) === key(r.id) || key(dn(n)) === key(r.id) || key(dn(n)) === key(r.name)) || null;
    const tName = r => normTeam(String(r.team).replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()));
    const prev = (() => { try { return stable(s - 1); } catch { return { drivers: [], teams: [] }; } })();
    const lastT = prev.teams.map(t => normTeam(t.name)), lastD = prev.drivers.map(d => d.name);
    const dRank = r => { const n = nameOf(r), i = n ? lastD.indexOf(n) : -1; return i < 0 ? 99 : i; };
    const all = (typeof upcomingRaces !== 'undefined' ? upcomingRaces : []).concat(DB.races).filter(u => u.season === s && u.round >= 1 && u.round < 90);
    const rounds = new Set(all.map(u => u.round)).size, first = rd === Math.min(...all.map(u => u.round));
    const pr = await fetch('/data/practice-results.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const pre = (pr?.races || []).filter(x => x.race.season === s).sort((a, b) => a.race.round - b.race.round);
    const preBest = n => pre.flatMap(x => (x.results || []).filter(y => y.driver === n && y.status === 'Finished' && y.position).map(y => ({ p: y.position, ev: x.race.event }))).sort((a, b) => a.p - b.p)[0];
    const quotes = new Map((j.quotes || []).map(q => [q.driver, q]));
    const qOf = r => quotes.get(r.id) || [...quotes.values()].find(q => key(q.name) === key(r.name));
    const ev = esc(race.event), ft = R.filter(r => r.team), res = R.filter(r => !r.team && /reserve/.test(r.role || ''));
    const champ = prev.drivers[0], champR = champ && R.find(r => nameOf(r) === champ.name), cTeam = prev.teams[0];
    const mateOf = r => R.find(x => x !== r && x.team && x.team === r.team);
    const nm = r => { const n = nameOf(r); return n ? '<a href="' + driverUrl(n) + '">' + esc(ed(dn(n))) + '</a>' : esc(ed(r.name)); };
    const teamsN = new Set(ft.map(tName)).size;
    // the opening paragraph: facts only
    const intro = [
      first ? `Season ${s} starts in ${ev} on ${esc(longDayUk(race.start))} at ${esc(hhmm(race.start))} UK: Round ${rd} of ${rounds}${race.format ? ', a ' + esc(race.format) : ''}.` : `Round ${rd} of ${rounds} takes the grid to ${ev} on ${esc(longDayUk(race.start))} at ${esc(hhmm(race.start))} UK${race.format ? ', a ' + esc(race.format) : ''}.`,
      first ? `${ft.length} full-time drivers line up across ${teamsN} teams, with ${res.length} reserves ready.` : '',
      first && champR ? `${nm(champR)} starts as the reigning drivers' champion${champR.team ? ', now at ' + esc(tName(champR)) + (mateOf(champR) ? ' alongside ' + nm(mateOf(champR)) : '') : ''}.` : '',
      first && cTeam ? `${esc(normTeam(cTeam.name))} are the reigning constructors' champions.` : '',
      first && pre.length ? `Pre-season brought ${pre.length} race${pre.length > 1 ? 's' : ''}: ` + pre.map(x => { const w = (x.results || []).find(y => y.position === 1 && y.status === 'Finished'); return w ? dL(w.driver) + ' won at ' + esc(x.race.event) : ''; }).filter(Boolean).join(', ') + '. No points, and not in the standings.' : '',
    ].filter(Boolean).map(t => '<p>' + t + '</p>').join('');
    const fact = r => { const n = nameOf(r), out = [], i = n ? lastD.indexOf(n) : -1;
      if (first && i === 0) out.push(`Season ${s - 1} drivers' champion`); else if (first && i > 0 && i < 10) out.push(`P${i + 1} in Season ${s - 1}`);
      const b = n && first ? preBest(n) : null; if (b) out.push(`best pre-season result P${b.p} (${esc(b.ev)})`);
      return out.length ? '<p class="d2-story-fact">' + out.join(' · ') + '</p>' : ''; };
    const qa = r => { const q = qOf(r); if (!q) return ''; return q.qa.map(x => '<div class="d2-story-qa"><p class="d2-story-q">' + esc(x.q) + '</p><blockquote>“' + esc(x.a).replace(/\n+/g, '</p><p>').replace(/^/, '') + '”</blockquote></div>').join(''); };
    const who = r => '<div class="d2-story-driver"><h4><img class="d2-story-helm" src="/p/helmet/' + encodeURIComponent(r.id) + '?top" alt="" loading="lazy" onerror="this.remove()">' + flag(nameOf(r) || r.name) + nm(r) + (r.number != null ? ' <span class="muted">#' + r.number + '</span>' : '') + '</h4>' + fact(r) + qa(r) + '</div>';
    const by = {}; ft.forEach(r => (by[tName(r)] ??= []).push(r));
    const rank = t => { const i = lastT.indexOf(t); return i < 0 ? 99 : i; };
    const teams = Object.keys(by).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    const teamBlocks = teams.map(t => '<section class="d2-story-team" style="--c:' + colour(t) + '"><h3>' + logo(t) + '<a href="' + teamUrl(t, s) + '">' + esc(t) + '</a></h3>' + by[t].sort((a, b) => dRank(a) - dRank(b) || (a.number ?? 99) - (b.number ?? 99)).map(who).join('') + '</section>').join('');
    const resQ = res.filter(qOf);
    const pubTxt = j.published ? 'Published ' + esc(when(j.publishAt)) + ' UK' : '';
    const draft = j.published ? '' : '<div class="d2-story-draft"><b>Draft, only admins can see this.</b> ' + (j.approved ? 'Approved by ' + esc(j.approved.by) + ': it goes up by itself on ' + esc(when(j.publishAt)) + ' UK with every answer sent by then. ' : '<b>Not approved</b>: nothing is published until it’s approved on Admin › Interviews. ') +
      (j.sent ? (j.quotes || []).length + ' of ' + j.asked + ' drivers have sent their answers so far.' : (j.quotes || []).length ? (j.quotes || []).length + ' answer' + ((j.quotes || []).length > 1 ? 's' : '') + ' so far (sent to ' + (j.sentTo || []).length + ' driver' + ((j.sentTo || []).length === 1 ? '' : 's') + ' only).' : 'The questions haven’t been sent to the whole grid yet (Admin › Interviews).') +
      ((j.held || []).length ? '<br><b>Held back (not in the article):</b> ' + j.held.map(h => esc(h.name) + ': ' + esc(h.why)).join(', ') : '') + '</div>';
    if (j.written) { const wmd = autoGraphics(j.written, await articleGraphics(s, rd, 'preview', first)); box.removeAttribute('aria-busy'); // the written article from the Articles chat (Mark, 31 Dec 2026)
      box.innerHTML = draft + storyMd(wmd, { tag: 'PFRL Paddock · ' + (first ? 'Season ' + s + ' preview' : 'Race preview'), title: tflag(race.event) + (first ? 'Season ' + s + ' starts in ' : '') + ev, meta: 'Season ' + s + ' · Round ' + rd + ' · ' + esc(when(race.start)) + ' UK' + (race.format ? ' · ' + esc(race.format) : '') + (pubTxt ? ' · ' + pubTxt : ''), colour: '#FF5F00',
        lineup: () => (setTimeout(() => lineupImage(s, R.slice(), lastT, dRank, nameOf), 0), '<div id="luImg" class="d2-calimg d2-story-img" aria-busy="true"></div>'),
        calendar: () => (setTimeout(() => calImage(s, DB.races.filter(r => r.season === s && r.round >= 1 && r.round < 90), (typeof upcomingRaces !== 'undefined' ? upcomingRaces : []).filter(u => u.season === s)), 0), '<div id="calImg" class="d2-calimg d2-story-img" aria-busy="true"></div>') });
      return; }
    box.removeAttribute('aria-busy');
    box.innerHTML = draft +
      '<header class="d2-story-cover" style="--c:#FF5F00"><span class="d2-tab o">PFRL Paddock · ' + (first ? 'Season ' + s + ' preview' : 'Race preview') + '</span><h1>' + tflag(race.event) + (first ? 'Season ' + s + ' starts in ' : '') + ev + '</h1>' +
      '<p class="muted">Season ' + s + ' · Round ' + rd + ' · ' + esc(when(race.start)) + ' UK' + (race.format ? ' · ' + esc(race.format) : '') + (pubTxt ? ' · ' + pubTxt : '') + '</p></header>' +
      '<section class="hub-card d2-story-body">' + intro + '</section>' +
      (first ? '<h2 class="d2-story-h">The Season ' + s + ' line-up</h2>' + (setTimeout(() => lineupImage(s, R.slice(), lastT, dRank, nameOf), 0), '<div id="luImg" class="d2-calimg d2-story-img" aria-busy="true"></div>') : '') +
      (pre.length && first ? '<h2 class="d2-story-h">Pre-season</h2><section class="hub-card d2-story-body"><ul class="booth-list">' + pre.map(x => '<li>' + tflag(x.race.event) + '<a href="#race/' + s + '/' + x.race.round + '"><b>Pre-season ' + (x.race.round - 90) + ' · ' + esc(x.race.event) + '</b></a>: ' +
        (x.results || []).filter(y => y.status === 'Finished' && y.position <= 3).sort((a, b) => a.position - b.position).map(y => 'P' + y.position + ' ' + dL(y.driver)).join(', ') + '</li>').join('') + '</ul><p class="muted">No points, and not in the standings or records.</p></section>' : '') +
      '<h2 class="d2-story-h">' + (quotes.size ? 'The drivers, in their own words' : 'The teams') + '</h2>' + teamBlocks +
      (() => { const shown = new Set([...ft, ...resQ].map(r => qOf(r)).filter(Boolean)), rest = (j.quotes || []).filter(q => !shown.has(q)); // e.g. the staff on commentary (31 Dec 2026)
        return rest.length ? '<h2 class="d2-story-h">From the team running PFRL</h2><section class="d2-story-team" style="--c:#FF5F00">' + rest.map(q => '<div class="d2-story-driver"><h4>' + esc(ed(q.name)) + '</h4>' + q.qa.map(x => '<div class="d2-story-qa"><p class="d2-story-q">' + esc(x.q) + '</p><blockquote>“' + esc(x.a) + '”</blockquote></div>').join('') + '</div>').join('') + '</section>' : ''; })() +
      (resQ.length ? '<h2 class="d2-story-h">The reserves</h2><section class="d2-story-team" style="--c:#B2A8A0">' + resQ.map(who).join('') + '</section>' : '') +
      (first ? '<h2 class="d2-story-h">The Season ' + s + ' calendar</h2>' + (setTimeout(() => calImage(s, DB.races.filter(r => r.season === s && r.round >= 1 && r.round < 90), (typeof upcomingRaces !== 'undefined' ? upcomingRaces : []).filter(u => u.season === s)), 0), '<div id="calImg" class="d2-calimg d2-story-img" aria-busy="true"></div>') : '') +
      '<section class="hub-card d2-story-body"><p><b>' + ev + '</b> · ' + esc(when(race.start)) + ' UK' + (race.format ? ' · ' + esc(race.format) : '') + '. <a href="#races/' + s + '">Full calendar</a> · <a href="#standings/' + s + '">Standings</a></p>' +
      (quotes.size ? '<p class="muted">Drivers’ answers are printed exactly as they sent them.</p>' : '') + '</section>';
  }
  // the written article (markdown from the Articles chat) as a site page: # title, ## sections, ### sub-heads, **bold**,
  // *italic*, > quotes, - lists, [links](url), ![pictures](/site/path), --- dividers, {{lineup}} and {{calendar}} graphics.
  // Everything is escaped; links only to this site or https; pictures only from this site.
  // the relevant graphics, put in by themselves and the right amount (Mark, 31 Dec 2026; editorial guide: no more than about
  // three sections in a row without a picture, and no graphics just to fill space). Each official graphic goes under the
  // section it belongs to (results under the race summary, standings under the championship, and so on); then any run of
  // three sections without a picture gets the next relevant one. If the article already places its own pictures, it's left alone.
  // The official race graphics are saved pictures, so a published article never changes.
  function autoGraphics(md, list) {
    if (/\{\{|!\[/.test(md) || !list.length) return md;
    const L = String(md).split('\n'), secs = []; L.forEach((l, i) => { if (/^## /.test(l.trim())) secs.push({ i, t: l.trim().slice(3).toLowerCase(), g: [] }); });
    if (!secs.length) return md;
    const used = new Set(), give = (sec, g) => { sec.g.push(g); used.add(g); (g.with || []).forEach(w => { if (!used.has(w)) { sec.g.push(w); used.add(w); } }); };
    for (const g of list) { if (used.has(g) || !g.re) continue; const sec = secs.find(x => g.re.test(x.t) && x.g.length < 2); if (sec) give(sec, g); }
    let run = 0; for (const sec of secs) { if (sec.g.length) { run = 0; continue; } if (++run >= 4) { const g = list.find(x => !used.has(x) && !x.only); if (g) { give(sec, g); run = 0; } } }
    for (const sec of [...secs].reverse()) if (sec.g.length) L.splice(sec.i + 1, 0, '', ...sec.g.map(g => g.token), '');
    return L.join('\n');
  }
  async function articleGraphics(s, rd, kind, first) {
    const j = await fetch('/p/race-graphics.json').then(r => r.ok ? r.json() : null).catch(() => null), items = j?.items || [];
    const of = (S, R, cap) => items.find(x => x.season === S && x.round === R && (cap instanceof RegExp ? cap.test(x.caption) : x.caption === cap));
    const G = (x, re, extra = {}) => x ? { token: '{{g:' + x.id + '|' + x.caption.replace(/[{}|]/g, '') + '}}', re, ...extra } : null;
    if (kind === 'review') {
      const ct = G(of(s, rd, "Constructors' standings"), null, { only: true });
      return [G(of(s, rd, 'Race results'), /60 seconds|result|summary|classification/), G(of(s, rd, /^Race Winner/), /winner|podium|race story|the story/),
        G(of(s, rd, "Drivers' standings"), /championship|standings|title/, { with: ct ? [ct] : [] }), G(of(s, rd, 'Starting grid'), /starting grid|the start\b|lights out|first lap/),
        G(of(s, rd, /^Driver of the Day/), /driver of the day|dotd|around the grid/), G(of(s, rd, /^Fastest Lap/), /fastest/), G(of(s, rd, 'Qualifying'), /qualif/),
        G(of(s, rd, /^Cleanest Driver/), /clean/), G(of(s, rd, /^Pole Position/), /pole/)].filter(Boolean);
    }
    // a preview: the line-up and calendar for the opener; the standings as they stand before this race
    const prior = items.filter(x => x.season === s && x.round < rd && x.round >= 1 && x.round < 90).sort((a, b) => b.round - a.round)[0];
    const lastS = prior ? null : items.filter(x => x.season === s - 1 && x.round < 90).sort((a, b) => b.round - a.round)[0];
    const pr = prior || lastS, ct = pr ? G(of(pr.season, pr.round, "Constructors' standings"), null, { only: true }) : null;
    return [first ? { token: '{{lineup}}', re: /grid guide|line-up|lineup|the teams|team by team/ } : null,
      pr ? G(of(pr.season, pr.round, "Drivers' standings"), prior ? /championship|standings|title|maths|hook/ : /last season|season \d+ (review|recap)|champion/, { with: ct ? [ct] : [], only: !prior }) : null,
      first ? { token: '{{calendar}}', re: /calendar|season ahead|the season|closing|together|ahead|final word/, only: true } : null].filter(Boolean);
  }
  function storyMd(md, o) {
    const okUrl = u => /^(\/(?!\/)|#)/.test(u) || /^https:\/\//.test(u), okImg = u => /^\/(?!\/)/.test(u) || /^https:\/\/pfrl\.co\.uk\//.test(u);
    const inl = t => esc(t).replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, u) => okImg(u) ? '<img class="d2-story-pic" src="' + u + '" alt="' + a + '" loading="lazy">' : '')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => okUrl(u) ? '<a href="' + u + '"' + (/^https:/.test(u) && !/^https:\/\/pfrl\.co\.uk/.test(u) ? ' target="_blank" rel="noopener"' : '') + '>' + a + '</a>' : a)
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<i>$2</i>');
    let title = o.title, out = '', body = '', para = [], list = [], quote = [];
    const flushP = () => { if (para.length) body += '<p>' + inl(para.join(' ')) + '</p>'; para = []; if (list.length) body += '<ul>' + list.map(x => '<li>' + inl(x) + '</li>').join('') + '</ul>'; list = [];
      if (quote.length) body += '<blockquote>' + quote.map(inl).join('<br>') + '</blockquote>'; quote = []; };
    const flush = () => { flushP(); if (body) out += '<section class="hub-card d2-story-body">' + body + '</section>'; body = ''; };
    String(md).split('\n').forEach((raw, n) => { const l = raw.trim();
      if (!l) return flushP();
      if (/^# /.test(l)) { flushP(); if (!out && !body) title = inl(l.slice(2)); else { flush(); out += '<h2 class="d2-story-h">' + inl(l.slice(2)) + '</h2>'; } return; }
      if (/^## /.test(l)) { flush(); out += '<h2 class="d2-story-h">' + inl(l.slice(3)) + '</h2>'; return; }
      if (/^#{3,} /.test(l)) { flushP(); body += '<h3>' + inl(l.replace(/^#+ /, '')) + '</h3>'; return; }
      if (/^(-{3,}|\*{3,})$/.test(l)) { flushP(); body += '<hr>'; return; }
      const gk = l.match(/^\{\{g:([a-f0-9]{8,40})(?:\|([^}]*))?\}\}$/); if (gk) { flush(); out += '<figure class="d2-story-gfx"><img src="/p/graphic/' + gk[1] + '" alt="' + esc(gk[2] || '') + '" loading="lazy"></figure>'; return; }
      const tk = l.match(/^\{\{(lineup|calendar)\}\}$/); if (tk) { flush(); if (o[tk[1]]) out += o[tk[1]](); return; }
      if (/^>\s?/.test(l)) { if (para.length || list.length) { const q = quote; quote = []; flushP(); quote = q; } quote.push(l.replace(/^>\s?/, '')); return; }
      if (/^[-*] /.test(l)) { if (para.length || quote.length) { const k = list; list = []; flushP(); list = k; } list.push(l.slice(2)); return; }
      if (list.length || quote.length) flushP(); para.push(l); });
    flush();
    return '<header class="d2-story-cover" style="--c:' + o.colour + '"><span class="d2-tab o">' + o.tag + '</span><h1>' + title + '</h1><p class="muted">' + o.meta + '</p></header>' + out;
  }
  // the race review, written by the site from the result and the post-race answers (Mark, 31 Dec 2026: "all"), Thursday 20:00
  async function fillReview(box, j, s, rd, race, when, ed) {
    const r = DB.races.find(x => x.season === s && x.round === rd), rows = r ? raceRows(r).slice().sort((a, b) => (fin(a) ? a.position : 99) - (fin(b) ? b.position : 99)) : [];
    const R = (typeof currentRoster !== 'undefined' ? currentRoster : []), key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const quotes = j.quotes || [], qOf = name => quotes.find(q => key(q.name) === key(name) || key(q.name) === key(dn(name)));
    const dL = n => isDriver(n) ? '<a href="' + driverUrl(n) + '">' + esc(ed(dn(n))) + '</a>' : esc(ed(dn(n)));
    const w = rows.find(x => fin(x) && x.position === 1), p2 = rows.find(x => fin(x) && x.position === 2), p3 = rows.find(x => fin(x) && x.position === 3);
    const intro = [w ? dL(w.driver) + ' won Round ' + rd + ' in ' + esc(race.event) + (w.team ? ' for ' + esc(normTeam(w.team)) : '') + '.' : '',
      p2 && p3 ? dL(p2.driver) + ' and ' + dL(p3.driver) + ' completed the podium.' : '',
      r?.pole ? 'Pole position: ' + dL(r.pole) + '.' : '', r?.fastestLapDriver ? 'Fastest lap: ' + dL(r.fastestLapDriver) + '.' : '',
      r && r.final === false ? 'The result is provisional until stewarding closes.' : ''].filter(Boolean).map(t => '<p>' + t + '</p>').join('');
    const table = '<ol class="d2-story-res">' + rows.map(x => '<li><b>' + (fin(x) ? 'P' + x.position : esc(x.status)) + '</b> ' + flag(x.driver) + dL(x.driver) + ' <span class="muted">' + esc(normTeam(x.team || '')) + '</span></li>').join('') + '</ol>';
    const words = rows.map(x => { const q = qOf(x.driver); if (!q) return ''; const e = R.find(y => key(y.name) === key(dn(x.driver)) || key(y.id) === key(x.driver));
      return '<div class="d2-story-driver" style="--c:' + colour(x.team) + '"><h4>' + (e ? '<img class="d2-story-helm" src="/p/helmet/' + encodeURIComponent(e.id) + '?top" alt="" loading="lazy" onerror="this.remove()">' : '') + flag(x.driver) + dL(x.driver) + ' <span class="muted">' + (fin(x) ? 'P' + x.position : esc(x.status)) + '</span></h4>' +
        q.qa.map(a => '<div class="d2-story-qa"><p class="d2-story-q">' + esc(a.q) + '</p><blockquote>“' + esc(a.a) + '”</blockquote></div>').join('') + '</div>'; }).join('');
    const draft = j.published ? '' : '<div class="d2-story-draft"><b>Draft, only admins can see this.</b> ' + (j.approved ? 'Approved: it goes up by itself on ' + esc(when(j.publishAt)) + ' UK.' : '<b>Not approved</b>: nothing is published until it’s approved on Admin › Interviews.') + ' ' + quotes.length + ' drivers have sent answers so far.</div>';
    if (j.written) { const wmd = autoGraphics(j.written, await articleGraphics(s, rd, 'review', false)); box.removeAttribute('aria-busy'); box.innerHTML = draft + storyMd(wmd, { tag: 'PFRL Paddock · Race review', title: tflag(race.event) + esc(race.event), meta: 'Season ' + s + ' · Round ' + rd + (j.published ? ' · Published ' + esc(when(j.publishAt)) + ' UK' : ''), colour: '#39FF00' }); return; }
    box.removeAttribute('aria-busy');
    box.innerHTML = draft + '<header class="d2-story-cover" style="--c:#39FF00"><span class="d2-tab o">PFRL Paddock · Race review</span><h1>' + tflag(race.event) + esc(race.event) + '</h1><p class="muted">Season ' + s + ' · Round ' + rd + (j.published ? ' · Published ' + esc(when(j.publishAt)) + ' UK' : '') + '</p></header>' +
      '<section class="hub-card d2-story-body">' + (intro || '<p class="muted">The result isn’t on the site yet.</p>') + '</section>' +
      (rows.length ? '<h2 class="d2-story-h">The result</h2><section class="hub-card d2-story-body">' + table + '<p><a href="#race/' + s + '/' + rd + '">Full result, laps and graphics</a> · <a href="#standings/' + s + '">Standings</a></p></section>' : '') +
      (words ? '<h2 class="d2-story-h">The drivers, in their own words</h2><section class="d2-story-team" style="--c:#FF5F00">' + words + '</section>' : '') +
      (quotes.length ? '<section class="hub-card d2-story-body"><p class="muted">Drivers’ answers are printed exactly as they sent them.</p></section>' : '');
  }
  const longDayUk = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
  const hhmm = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  function drivers(s) {
    s = Number(s) || current;
    if (!stable(s).drivers.length) return lineUp(s);
    let mine = ''; try { mine = localStorage.getItem(myDriverKey) || ''; } catch { }
    const st = stable(s), inSeason = new Set(st.drivers.map(d => d.name));
    const others = driverNames.filter(n => !inSeason.has(n)).sort((a, b) => dn(a).localeCompare(dn(b)));
    return '<div class="hub-page-head"><h1>Drivers</h1>' + seasonChips('drivers', s) + '</div>' +
      // one block per team, two race seats each, in constructors' order; everyone else under Reserves (Mark, 11 Dec 2026)
      (() => {
        const pos = d => st.drivers.indexOf(d) + 1;
        // each driver (Mark, 11 Dec 2026): helmet, name and number, wins and podiums, last three finishes, points; reserves show who they drove for
        const rowsOf = n => DB.results.filter(r => r.driver === n && r.season === s && r.round >= 1).sort((a, b) => a.round - b.round);
        const form = n => rowsOf(n).slice(-3).map(r => '<i class="' + (fin(r) ? (r.position <= 3 ? 'p' + r.position : r.points ? 'pts' : 'np') : 'dnf') + '" title="R' + r.round + '">' + (fin(r) ? r.position : 'R') + '</i>').join('');
        const facts = d => { const rr = rowsOf(d.name), w = rr.filter(r => fin(r) && r.position === 1).length, pd = rr.filter(r => fin(r) && r.position <= 3).length;
          const teams = d.reserve ? [...new Set(rr.map(r => normTeam(r.team)))].join(', ') : '';
          return [rr.length + ' start' + (rr.length === 1 ? '' : 's'), w ? w + ' win' + (w === 1 ? '' : 's') : '', pd ? pd + ' podium' + (pd === 1 ? '' : 's') : '', teams ? 'drove for ' + esc(teams) : ''].filter(Boolean).join(' · '); };
        const drow = d => '<a class="d2-tm-d' + (d.name === mine ? ' me' : '') + '" href="' + driverUrl(d.name) + '" data-name="' + esc(dn(d.name).toLowerCase()) + '" data-num="' + (num(d.name) ?? '') + '"><span class="d2-tm-pos' + (pos(d) <= 3 ? ' p' + pos(d) : '') + '">P' + pos(d) + '</span><span class="d2-tm-hw"><img class="d2-tm-helm" src="' + STUDIO + '/p/helmet/' + encodeURIComponent(studioId(d.name)) + '?top" alt="" loading="lazy" onerror="this.remove()"></span><span class="d2-tm-name">' + flag(d.name) + esc(dn(d.name)) + (num(d.name) != null ? '<small>#' + num(d.name) + '</small>' : '') + '<em><span class="d2-form-row d2-tm-form">' + form(d.name) + '</span>' + facts(d) + '</em></span><b>' + d.points + '<i>pts</i></b></a>';
        // team-mates: races both finished or started together, the higher classified scores
        const h2h = (a, b) => { let x = 0, y = 0; for (const r of rowsOf(a.name)) { const o = rowsOf(b.name).find(q => q.round === r.round && normTeam(q.team) === normTeam(r.team)); if (!o) continue; const pa = fin(r) ? r.position : 99, pb = fin(o) ? o.position : 99; if (pa === 99 && pb === 99) continue; pa < pb ? x++ : y++; } return x + y ? '<div class="d2-tm-h2h"><small>Race head-to-head</small><span>' + esc(dn(a.name)) + ' <b>' + x + '–' + y + '</b> ' + esc(dn(b.name)) + '</span></div>' : ''; };
        const used = new Set();
        const blocks = st.teams.filter(t => !/^reserve/i.test(t.name)).map((t, k) => {
          const seats = st.drivers.filter(d => !d.reserve && normTeam(d.team) === normTeam(t.name)).sort((a, b) => b.starts - a.starts || b.points - a.points).slice(0, 2).sort((a, b) => b.points - a.points);
          seats.forEach(d => used.add(d.name));
          return '<section class="d2-tm' + (seats.some(d => d.name === mine) ? ' mine' : '') + '" style="--c:' + colour(t.name) + '"><a class="d2-tm-head" href="' + teamUrl(t.name, s) + '"><span class="d2-tm-rank">P' + (k + 1) + '</span>' + logo(t.name) + '<span class="d2-tm-team">' + esc(t.name) + '</span><b>' + t.points + '<i>pts</i></b></a>' +
            (seats.length ? seats.map(drow).join('') : '<span class="d2-tm-empty">No race seat filled</span>') + (seats.length === 2 ? h2h(seats[0], seats[1]) : '') + '</section>';
        });
        const res = st.drivers.filter(d => !used.has(d.name)).sort((a, b) => b.points - a.points);
        const resBlock = res.length ? '<section class="d2-tm d2-tm-res" style="--c:#B2A8A0"><div class="d2-tm-head"><span class="d2-res"><b class="rlogo"><img src="assets/brand/reserve-r.png" alt="R" width="20" height="20"></b><i></i>Reserves</span></div>' + res.map(drow).join('') + '</section>' : '';
        return '<div class="d2-tmtools"><input type="search" class="d2-tm-search" placeholder="Find a driver: name or car number" aria-label="Find a driver by name or car number" oninput="const q=this.value.trim().toLowerCase().replace(/^#/,\'\');const hit=r=>!q||r.dataset.name.includes(q)||(/^\\d+$/.test(q)&&r.dataset.num===q);document.querySelectorAll(\'.d2-tm-d\').forEach(r=>r.classList.toggle(\'d2-hide\',!hit(r)));const none=!!q&&![...document.querySelectorAll(\'.d2-tm-d\')].some(r=>!r.classList.contains(\'d2-hide\'));const m=document.getElementById(\'d2TmNone\');if(m){m.hidden=!none;m.textContent=\'No driver found for &quot;\'+this.value.trim()+\'&quot;. Try a name or a car number.\'}document.querySelectorAll(\'.d2-tm\').forEach(t=>t.classList.toggle(\'d2-hide\',!!q&&![...t.querySelectorAll(\'.d2-tm-d\')].some(r=>!r.classList.contains(\'d2-hide\'))))"><p id="d2TmNone" class="d2-none" role="status" hidden></p></div><div class="d2-tms">' + blocks.join('') + resBlock + '</div>';
      })() +
      ''; // no "other drivers" list (Mark, 10 Dec): anyone can still pick themselves under My driver on Home
  }






  // ---------- tidy-up (Mark, 10 Dec): one page for each thing, nothing said twice ----------
  // Run the older page code for another address and keep only the parts we want.
  function legacy(hash) {
    const save = location.hash, base = location.pathname + location.search;
    history.replaceState(null, '', base + hash);
    let out = '';
    try { out = coreRoute() || ''; } finally { history.replaceState(null, '', base + save); }
    const box = document.createElement('div'); box.innerHTML = out; return box;
  }
  const panelOf = (box, title) => [...box.querySelectorAll('.panel')].find(p => p.querySelector('h2')?.textContent.trim() === title);
  const bodyOf = panel => { panel.querySelector(':scope > h2')?.remove(); return panel.innerHTML; };
  // The parts of the old "Full career stats" page that the driver page didn't already show
  // Qualifying and race form (Mark, 11 Dec 2026: the old chart "doesn't make a lot of sense"): one season at a time,
  // fits the screen, a track flag under each round, DNFs marked in red at the bottom, tap a round to open it.
  function formCard(name, s) {
    const rows = DB.results.filter(r => r.driver === name && r.season === s && r.round >= 1).sort((a, b) => a.round - b.round);
    if (rows.length < 2) return '';
    const phone = matchMedia('(max-width:600px)').matches, n = rows.length, W = phone ? 360 : 640, H = phone ? 270 : 250, L = 34, R = 12, T = 16, B = 52, pw = W - L - R, ph = H - T - B;
    const worst = Math.max(10, ...rows.map(r => Math.max(fin(r) ? r.position : 0, Number.isFinite(r.qual) ? r.qual : 0)));
    const x = i => L + (n === 1 ? pw / 2 : i * pw / (n - 1)), y = v => T + (v - 1) * ph / (worst - 1);
    const grid = [1, 5, 10, worst].filter((v, i, a) => v <= worst && a.indexOf(v) === i).map(v => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#2a2a30" stroke-dasharray="3 5"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" fill="#8a8a94" font-size="11" text-anchor="end">P' + v + '</text>').join('');
    const line = (get, col) => { let d = '', pts = ''; rows.forEach((r, i) => { const v = get(r); if (v == null) { d += ' '; return; } d += (d && !d.endsWith(' ') ? ' L' : ' M') + x(i).toFixed(1) + ',' + y(v).toFixed(1); pts += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="4.5" fill="' + col + '" stroke="#0b0b0d" stroke-width="2"/>'; });
      return '<path d="' + d.trim() + '" fill="none" stroke="' + col + '" stroke-width="2.5" stroke-linejoin="round"/>' + pts; };
    const q = r => Number.isFinite(r.qual) && r.qual > 0 ? r.qual : null, f = r => fin(r) ? r.position : null;
    const dnfs = rows.map((r, i) => fin(r) ? '' : '<text x="' + x(i) + '" y="' + (T + ph + 15) + '" fill="#FF4D4D" font-size="11" font-weight="800" text-anchor="middle">' + esc(r.status || 'DNF') + '</text>').join('');
    const labels = rows.map((r, i) => '<a href="' + raceUrl(r) + '"><rect x="' + (x(i) - 16) + '" y="' + T + '" width="32" height="' + (H - T) + '" fill="transparent"/><text x="' + x(i) + '" y="' + (H - 24) + '" fill="#cfcfd6" font-size="11" font-weight="700" text-anchor="middle">R' + r.round + '</text><text x="' + x(i) + '" y="' + (H - 9) + '" fill="#8a8a94" font-size="9.5" text-anchor="middle">' + esc((r.event || '').slice(0, phone ? 3 : 6)) + '</text></a>').join('');
    const svg = '<svg class="d2-form" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Qualifying and race positions, Season ' + s + '">' + grid + line(q, '#FF5F00') + line(f, '#39FF00') + dnfs + labels + '</svg>';
    return fcard('Qualifying and race form · Season ' + s, svg + '<div class="d2-form-key"><span><i style="background:#FF5F00"></i>Qualifying</span><span><i style="background:#39FF00"></i>Race finish</span><span class="muted">Higher is better. Tap a round to open it.</span></div>');
  }
  function careerExtras(name, s) {
    const box = legacy('#driver/' + encodeURIComponent(name));
    const strip = panelOf(box, 'Driver HQ')?.querySelector('.form-strip');
    strip?.querySelectorAll('.form-tile strong').forEach(b => { const m = /^P([123])$/.exec(b.textContent.trim()); if (m) b.classList.add('p' + m[1]); });
    return '' /* Last five races removed: the season results table above shows them (Mark, 1 Jan 2027) */ +
      formCard(name, s) +
      wetDry(name) + trackBests(name);
    // the old green career card is gone (Mark, 10 Dec: "still shit"); driver cards are made in the Driver Studio
  }
  // Best at each track (Mark, 10 Dec): one compact row per track, with its flag
  // Wet and dry (Mark, 11 Dec 2026): qualifying and race counted separately, so Shanghai is wet qualifying and a dry race.
  // A session counts as wet only where a race is marked "wet"; qualifying with no times and no recorded conditions is left unclassified.
  function wetDry(name) {
    const rows = DB.results.filter(r => r.driver === name && r.round >= 1);
    if (!rows.length) return '';
    const rc = r => DB.races.find(x => x.season === r.season && x.round === r.round) || {};
    const hasQ = r => !!rc(r).qualiConditions || DB.results.some(x => x.season === r.season && x.round === r.round && x.qlap > 0);
    const qWet = r => ['quali', 'both', 'quali-mixed'].includes(rc(r).wet), rWet = r => ['race', 'both'].includes(rc(r).wet);
    const avg = (xs, d = 1) => xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(d) : '-';
    const q = wet => rows.filter(r => Number.isFinite(r.qual) && hasQ(r) && qWet(r) === wet);
    const r_ = wet => rows.filter(r => rWet(r) === wet);
    const qs = [q(false), q(true)], rs = [r_(false), r_(true)];
    const qRow = (k, f) => '<tr><td>' + k + '</td>' + qs.map(x => '<td class="n">' + (x.length ? f(x) : '-') + '</td>').join('') + '</tr>';
    const rRow = (k, f) => '<tr><td>' + k + '</td>' + rs.map(x => '<td class="n">' + (x.length ? f(x) : '-') + '</td>').join('') + '</tr>';
    const fins = x => x.filter(fin), gains = x => x.filter(r => fin(r) && Number.isFinite(r.grid) && r.grid > 0).map(r => r.grid - r.position);
    const signed = v => v === '-' ? v : (v > 0 ? '+' : '') + v;
    const head = (a, b) => '<thead><tr><th></th><th class="n">' + a + '</th><th class="n"><span class="d2-wet">' + TYRE(b.includes('qualifying') ? 'quali' : 'race') + '</span>' + b + '</th></tr></thead>';
    const qt = '<table class="hub-table d2-wd">' + head('Dry qualifying', 'Wet qualifying') + '<tbody>' +
      qRow('Sessions', x => x.length) + qRow('Pole positions', x => x.filter(r => r.qual === 1).length) + qRow('Top 3 starts', x => x.filter(r => r.qual <= 3).length) +
      qRow('Average position', x => avg(x.map(r => r.qual))) + qRow('Best position', x => 'P' + Math.min(...x.map(r => r.qual))) + '</tbody></table>';
    const rt = '<table class="hub-table d2-wd">' + head('Dry race', 'Wet race') + '<tbody>' +
      rRow('Races', x => x.length) + rRow('Wins', x => x.filter(r => fin(r) && r.position === 1).length) + rRow('Podiums', x => x.filter(r => fin(r) && r.position <= 3).length) +
      rRow('Average finish', x => avg(fins(x).map(r => r.position))) + rRow('Average points', x => avg(x.map(r => r.points || 0))) +
      rRow('Average places gained', x => signed(avg(gains(x)))) + rRow('DNFs', x => x.filter(r => !fin(r)).length) + '</tbody></table>';
    return fcard('Wet and dry', '<div class="d2-wd-pair"><div><h3 class="d2-wd-h">Qualifying</h3>' + qt + '</div><div><h3 class="d2-wd-h">Race</h3>' + rt + '</div></div>' +
      '<p class="d2-note">Qualifying and race are counted separately: China (Season 12) was wet qualifying and a dry race. Miami (Season 12) was dry qualifying and a wet race; only the top ten qualifying places are recorded there. Round 0 is not counted.</p>');
  }
  function trackBests(name) {
    const by = {};
    for (const r of DB.results.filter(x => x.driver === name)) { const t = by[r.event] ||= { e: r.event, n: 0, best: null, pts: 0, race: null }; t.n++; t.pts += r.points || 0; if (!t.last || r.season > t.last.season || (r.season === t.last.season && r.round > t.last.round)) t.last = r; if (fin(r) && (t.best == null || r.position < t.best)) { t.best = r.position; t.race = r; } }
    const list = Object.values(by).sort((a, b) => (a.best ?? 99) - (b.best ?? 99) || b.pts - a.pts || a.n - b.n); // best finish first (Mark, 10 Dec); same points: fewer races first (Mark, 13 Dec)
    if (!list.length) return '';
    return fcard('Best at each track', top10(list.length) + tbl('hub-tracks top10', ['Track', 'Races', 'Best', 'Pts'], list.map(t =>
      '<tr><td>' + tflag(t.e) + '<a href="' + circuitUrl(t.e) + '">' + esc(t.e) + '</a></td><td class="n">' + t.n + '</td><td class="n fin' + (t.best && t.best <= 3 ? ' p' + t.best : '') + '">' + (t.best ? WET(t.race, 'race') + '<a href="' + raceUrl(t.race) + '">P' + t.best + '</a>' : t.last ? '<a href="' + raceUrl(t.last) + '">' + esc(t.last.status || 'DNF') + '</a>' : '-') + '</td><td class="n b">' + t.pts + '</td></tr>')));
  }
  // title permutations for the Booth (Mark, 14 Dec 2026: "commentators will need to know permutations, particularly in the last races of a season"):
  // what each contender needs (from What's at stake) and a calculator: pick where each contender finishes, see who is champion.
  // Same points as the standings (P1 26 … P15 1), level on points settled on countback (most wins, then seconds, and so on).
  function titleCalc(s) {
    // ready-made title scenarios, no picking (Mark, 14 Dec 2026: "automatic table"): for each place a challenger could finish,
    // where the leader needs to finish. Points as the standings (P1 26 … P15 1); level on points goes to countback (wins, then seconds…)
    const left = upcomingRaces.filter(u => u.season === s && !DB.races.some(r => r.season === s && r.round === u.round)).length;
    if (!left) return '';
    const P = [26, 21, 17, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], st = stable(s), D = st.drivers || [], L = D[0];
    if (!L) return '';
    const rivals = D.slice(1).filter(d => d.points + 26 * left >= L.points);
    if (!rivals.length) return '';
    const still = 26 * (left - 1), ptsOf = p => p ? P[p - 1] : 0, lab = p => p ? 'P' + p : 'out of the points';
    const cb = (a, b) => { for (let p = 1; p <= 30; p++) { const d = (a[p] || 0) - (b[p] || 0); if (d) return d; } return 0; };
    const add = (f, p) => { const g = { ...(f || {}) }; if (p) g[p] = (g[p] || 0) + 1; return g; };
    const nameL = '<b>' + esc(dn(L.name)) + '</b>';
    const blocks = rivals.map(C => {
      const nameC = '<b>' + esc(dn(C.name)) + '</b>';
      const safe = (lp, rp) => { const a = L.points + ptsOf(lp), b = C.points + ptsOf(rp); if (left > 1) return a - b > still; return a > b || (a === b && cb(add(L.finishes, lp), add(C.finishes, rp)) > 0); };
      const rows = [];
      for (const rp of [...Array.from({ length: 15 }, (_, k) => k + 1), 0]) {
        const ok = [...Array.from({ length: 15 }, (_, k) => k + 1), 0].filter(lp => lp !== rp || lp === 0).filter(lp => safe(lp, rp));
        let worst = null; for (const lp of [...Array.from({ length: 15 }, (_, k) => k + 1), 0]) { if (lp === rp && lp) continue; if (safe(lp, rp)) worst = lp; else break; }
        const all = ok.length && worst === 0, none = !ok.length;
        const txt = left === 1
          ? (all ? nameL + sheText(L.name, ' is champion whatever he does') : none ? nameC + ' is champion whatever ' + esc(dn(L.name)) + ' does' : nameL + ' needs ' + lab(worst) + ' or higher, otherwise ' + nameC + ' is champion')
          : (all ? nameL + sheText(L.name, ' wins the title this race whatever he does') : none ? 'The title can\'t be decided this race' : nameL + ' wins the title this race with ' + lab(worst) + ' or higher');
        const last = rows[rows.length - 1];
        if (last && last.txt === txt) last.to = rp; else rows.push({ from: rp, to: rp, txt });
      }
      const range = r => r.from === r.to ? lab(r.from) : r.to === 0 ? lab(r.from) + ' or lower' : lab(r.from) + ' to ' + lab(r.to);
      return '<h3 class="d2-wd-h">If ' + flag(C.name) + esc(dn(C.name)) + ' finishes…</h3><div class="tc-tab">' + rows.map(r => '<div class="tc-r"><b>' + range(r) + '</b><span>' + r.txt + '.</span></div>').join('') + '</div>';
    }).join('');
    return card(left === 1 ? 'Title scenarios' : 'Can it be decided this race?', blocks + (rivals.length > 1 ? '<p class="d2-note">Each table assumes the other challengers don\'t pass ' + esc(dn(L.name)) + '.</p>' : '') + '<p class="d2-note">Points as in the standings (P1 26 down to P15 1). Level on points is settled on countback: most wins, then most second places, and so on. Teams: see the left.</p>');
  }
  // what each driver needs in a two-driver fight this race (Mark, 14 Dec 2026: "have we got things like that for each battle?"):
  // for every place the chaser could finish, where the driver ahead must finish to stay ahead. Same points and countback as the standings.
  function pairNeeds(A, B, left) {
    if (!A || !B) return '';
    if (B.points > A.points || (B.points === A.points && false)) [A, B] = [B, A];
    if (A.points - B.points > 26) return '';
    const P = [26, 21, 17, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], ptsOf = p => p ? P[p - 1] : 0, lab = p => p ? 'P' + p : 'out of the points';
    const cb = (a, b) => { for (let p = 1; p <= 30; p++) { const d = (a[p] || 0) - (b[p] || 0); if (d) return d; } return 0; };
    const add = (f, p) => { const g = { ...(f || {}) }; if (p) g[p] = (g[p] || 0) + 1; return g; };
    const nA = '<b>' + esc(dn(A.name)) + '</b>', nB = '<b>' + esc(dn(B.name)) + '</b>', places = [...Array.from({ length: 15 }, (_, k) => k + 1), 0];
    const ahead = (lp, rp) => { const a = A.points + ptsOf(lp), b = B.points + ptsOf(rp); return a > b || (a === b && cb(add(A.finishes, lp), add(B.finishes, rp)) > 0); };
    const rows = [];
    for (const rp of places) {
      let worst = null, any = false; for (const lp of places) { if (lp && lp === rp) continue; if (ahead(lp, rp)) { worst = lp; any = true; } else break; }
      const kind = any && worst === 0 ? 'safe' : !any ? 'passed' : 'needs';
      const last = rows[rows.length - 1]; if (last && last.kind === kind && (kind !== 'needs' || last.worst === worst)) last.to = rp; else rows.push({ from: rp, to: rp, kind, worst });
    }
    if (rows.length === 1 && rows[0].kind === 'safe') return '';
    const when = left === 1 ? 'in the final standings' : 'after this race';
    // the usual close fight: the one ahead just has to finish ahead (or both outside the points)
    const beat = rows.every(r => r.kind !== 'needs' || (r.from === r.to && r.worst === r.from - 1)) && rows.filter(r => r.kind === 'needs').length > 1;
    const summary = beat ? (() => { const safeFrom = rows.find(r => r.kind === 'safe'); return '<p class="tc-one">' + nA + ' stays ahead ' + when + ' by finishing ahead of ' + esc(dn(B.name)) + (safeFrom ? ', or if ' + esc(dn(B.name)) + ' finishes ' + (safeFrom.to === 0 && safeFrom.from === 0 ? 'out of the points' : lab(safeFrom.from) + ' or lower') : '') + '.</p>'; })() : ''; // every fight also gets the grid, so they all read the same (Mark, 14 Dec 2026)
    const range = r => r.from === r.to ? lab(r.from) : r.to === 0 ? lab(r.from) + ' or lower' : lab(r.from) + '–' + lab(r.to);
    // a two-row grid: where the chaser finishes on top, what the driver ahead needs underneath (Mark, 14 Dec 2026: "doesn't read easily")
    const cell = r => r.kind === 'safe' ? '<td class="safe">Any</td>' : r.kind === 'passed' ? '<td class="passed">Passed</td>' : '<td>' + (r.worst ? 'P' + r.worst + (r.worst > 1 ? '+' : '') : 'Any') + '</td>';
    const head = r => '<th>' + (r.from === r.to ? lab(r.from).replace('out of the points', 'No pts') : r.to === 0 ? 'P' + r.from + '+' : 'P' + r.from + '–' + r.to) + '</th>';
    const chunks = []; const per = innerWidth < 600 ? 3 : 6; for (let k = 0; k < rows.length; k += per) chunks.push(rows.slice(k, k + per)); // six to a line, so it never needs scrolling
    return summary + '<div class="tc-gridwrap">' + chunks.map(ch => '<table class="tc-grid"><tr><td class="tc-lab">' + esc(dn(B.name)) + ' finishes</td>' + ch.map(head).join('') + '</tr><tr><td class="tc-lab">' + esc(dn(A.name)) + ' needs</td>' + ch.map(cell).join('') + '</tr></table>').join('') + '</div><p class="tc-h">' + (left === 1 ? 'Final standings.' : 'After this race.') + ' "P5+" means P5 or higher.</p>';
  }
  // championship fights lead "Fights to watch" in the Booth (Mark, 14 Dec 2026: "why isn't the championships the main things to watch")
  function titleFights(s, st) {
    const left = upcomingRaces.filter(u => u.season === s && !DB.races.some(r => r.season === s && r.round === u.round)).length;
    if (!left) return '';
    const maxD = 26 * left, maxT = (26 + 21) * left, pts = n => n + (n === 1 ? ' point' : ' points'), out = [];
    const D = st.drivers || [], T = st.teams || [];
    if (D[0]) { const r = D.slice(1).filter(d => d.points + maxD >= D[0].points);
      out.push('<li class="booth-title"><b>Drivers\' title:</b> ' + (r.length ? flag(D[0].name) + '<b>' + esc(dn(D[0].name)) + '</b> leads ' + r.map(d => flag(d.name) + '<b>' + esc(dn(d.name)) + '</b> by ' + pts(D[0].points - d.points)).join(', ') + '. ' + maxD + ' points still to win.' : flag(D[0].name) + '<b>' + esc(dn(D[0].name)) + '</b> is already champion.') + '</li>'); }
    if (T[0]) { const r = T.slice(1).filter(t => t.points + maxT >= T[0].points);
      out.push('<li class="booth-title"><b>Teams\' title:</b> ' + (r.length ? '<b>' + esc(T[0].name) + '</b> lead ' + r.map(t => '<b>' + esc(t.name) + '</b> by ' + pts(T[0].points - t.points)).join(', ') + '. ' + maxT + ' points still to win per team.' : '<b>' + esc(T[0].name) + '</b> are already champions.') + '</li>'); }
    return out.join('');
  }
  // Home before the first race: the new line-up, team by team (Mark, 20 Dec 2026)
  function preSeasonList(s) {
    // the line-up graphic on Home, as cards you can tap: team, car, both drivers with helmet, number and flag (Mark, 21 Dec 2026)
    const R = typeof currentRoster !== 'undefined' ? currentRoster : [];
    const sq = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const key = r => Object.keys(reg).find(k => sq(k) === sq(r.id)) || Object.keys(reg).find(k => sq(reg[k]?.display) === sq(r.name) || sq(k) === sq(r.name)) || r.name;
    const ft = R.filter(r => r.role === 'full-time' && r.team);
    const res = R.filter(r => /reserve/.test(r.role)).sort((a, b) => (a.number ?? 999) - (b.number ?? 999));
    // teams in last season's constructors' order, team-mates by last season's drivers' standings (Mark, 21 Dec 2026)
    const last = (() => { try { return stable(Number(s) - 1); } catch { return { teams: [], drivers: [] }; } })();
    const tOrder = last.teams.map(t => normTeam(t.name)), dOrder = last.drivers.map(d => d.name);
    const tRank = t => { const i = tOrder.indexOf(normTeam(t)); return i < 0 ? 99 : i; }, dRank = r => { const i = dOrder.indexOf(key(r)); return i < 0 ? 999 : i; };
    // every team shows two seats; an empty one is a "Free seat" tile (Mark, 24 Dec 2026)
    const ALL = ['Cadillac', 'Mercedes', 'Racing Bulls', 'Alpine', 'Red Bull', 'Ferrari', 'Williams', 'Aston Martin', 'Audi', 'McLaren', 'Haas'];
    const teams = [...new Set([...ft.map(r => normTeam(r.team)), ...(ft.length ? ALL : [])])].sort((a, b) => tRank(a) - tRank(b) || a.localeCompare(b));
    const free = '<div class="lu-d lu-free"><img class="lu-helm" src="/assets/brand/pfrl-default-helmet.png" alt=""><span class="lu-n"><i>&nbsp;</i><span>Free seat</span></span></div>';
    const helm = r => '<img class="lu-helm" src="' + STUDIO + '/p/helmet/' + encodeURIComponent(r.id) + '?top" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/brand/pfrl-default-helmet.png\'">';
    const drv = r => '<a class="lu-d" href="' + driverUrl(key(r)) + '">' + helm(r) + '<span class="lu-n">' + '<i>' + flag(key(r)) + (r.number != null ? '<b>#' + r.number + '</b>' : '') + '</i><span>' + esc(dn(key(r))) + '</span></span></a>';
    const car = slug => '<img class="lu-car" src="/assets/teams/cars/' + slug + '.png" alt="" loading="lazy" onerror="this.remove()">';
    const teamCard = t => '<div class="lu-t" style="--c:' + colour(t) + '"><a class="lu-head" href="' + teamUrl(t, s) + '">' + logo(t) + '<b>' + esc(t) + '</b>' + car(t.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '</a><div class="lu-ds">' +
      ft.filter(r => normTeam(r.team) === t).sort((a, b) => dRank(a) - dRank(b) || (a.number ?? 999) - (b.number ?? 999)).map(drv).join('') + free.repeat(Math.max(0, 2 - ft.filter(r => normTeam(r.team) === t).length)) + '</div></div>';
    const resCard = res.length ? '<div class="lu-t lu-res" style="--c:#FF5F00"><div class="lu-head"><img class="d2-tl" src="assets/brand/reserve-r.png" alt=""><b>Reserves</b>' + car('pfrl') + '</div><div class="lu-ds">' + res.map(drv).join('') + '</div></div>' : '';
    return '<div class="lu-grid">' + teams.map(teamCard).join('') + resCard + '</div>';
  }

  // Before the first race of a new season: everyone on 0, in the line-up from the draw (Mark, 20 Dec 2026: "fresh, with the new season")
  function preSeasonTables(s, compact) {
    if (s !== current || typeof currentRoster === 'undefined') return '';
    const sq = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''), byId = new Map(currentRoster.map(r => [r.id, r.name]));
    const key = id => Object.keys(reg).find(k => sq(k) === sq(id)) || Object.keys(reg).find(k => sq(reg[k]?.display) === sq(byId.get(id)) || sq(k) === sq(byId.get(id))) || byId.get(id) || id;
    // teams in last season's constructors' order, Baku included (Mark, 21 Dec 2026); a team with no result last season goes after
    const lastOrder = (() => { try { return stable(Number(s) - 1).teams.map(t => normTeam(t.name)); } catch { return []; } })();
    const tRank = t => { const i = lastOrder.indexOf(normTeam(t)); return i < 0 ? 99 : i; };
    // team-mates: higher in last season's drivers' standings first, then anyone new (Mark, 21 Dec 2026: AngryGuns before SamanthaSays)
    const lastDrivers = (() => { try { return stable(Number(s) - 1).drivers.map(d => d.name); } catch { return []; } })();
    const dRank = r => { const i = lastDrivers.indexOf(key(r.id)); return i < 0 ? 999 : i; };
    const ft = currentRoster.filter(r => r.role === 'full-time' && r.team).sort((a, b) => tRank(a.team) - tRank(b.team) || normTeam(a.team).localeCompare(normTeam(b.team)) || dRank(a) - dRank(b) || (a.number ?? 999) - (b.number ?? 999));
    if (!ft.length) return '';
    const res = currentRoster.filter(r => /reserve/.test(r.role)).sort((a, b) => (a.number ?? 999) - (b.number ?? 999));
    const L = 'style="text-align:left"', drow = (r, team) => '<tr><td class="pos" ' + L + '>–</td><td ' + L + '>' + flag(key(r.id)) + dLink(key(r.id)) + '</td><td class="d2-teamc" ' + L + '>' + (team ? tLink(team, s) : RES) + '</td><td class="num">0</td></tr>';
    const teams = [...new Set(ft.map(r => normTeam(r.team)))];
    // Home: compact, full-time drivers only, with a link to the full tables (Mark, 31 Dec 2026: "taking up far too much space")
    return '<div class="hub-grid wide' + (compact ? ' d2-compact' : '') + '">' + card('Drivers\' championship', '<table class="hub-standings d2-pre" style="width:100%"><thead><tr><th ' + L + '>#</th><th ' + L + '>Driver</th><th ' + L + '>Team</th><th class="num">Pts</th></tr></thead><tbody>' + ft.map(r => drow(r, r.team)).join('') + '</tbody></table>' + (compact || !res.length ? '' : '<details class="d2-resfold"><summary>Reserves (' + res.length + ')</summary><table class="hub-standings d2-pre" style="width:100%"><tbody>' + res.map(r => drow(r, null)).join('') + '</tbody></table></details>') /* reserves folded away before Round 1 (Mark, 1 Jan 2027: too long on a phone) */ + (compact ? more('#standings/' + s, 'Full standings') : '')) +
      card('Constructors\' championship', '<table class="hub-standings d2-pre" style="width:100%"><thead><tr><th ' + L + '>#</th><th ' + L + '>Team</th><th ' + L + '>Drivers</th><th class="num">Pts</th></tr></thead><tbody>' + teams.map(t => '<tr><td class="pos" ' + L + '>–</td><td class="d2-teamc" ' + L + '>' + tLink(t, s) + '</td><td style="text-align:left;font-size:12px;color:#a9a9b3;white-space:normal">' + ft.filter(r => normTeam(r.team) === t).map(r => esc(dn(key(r.id)))).join(' · ') + '</td><td class="num">0</td></tr>').join('') + '</tbody></table>') + '</div>';
  }
  // What's at stake (Mark, 10 Dec): rebuilt in the Home format. Facts only: the points table, the points still available,
  // and the countback rule (most wins, then most seconds, and so on). Nothing about who will race.
  function stakesPage(s, raceWeekOnly) {
    s = Number(s) || current;
    const nx = upcomingRaces.filter(u => u.season === s && !DB.races.some(r => r.season === u.season && r.round === u.round)).sort((a, b) => a.round - b.round)[0];
    if (!nx || (raceWeekOnly === true && Date.parse(nx.start) - Date.now() > 7 * 864e5)) return '';
    const left = upcomingRaces.filter(u => u.season === s && u.round >= nx.round && !DB.races.some(r => r.season === u.season && r.round === u.round)).length;
    const P = [26, 21, 17, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], maxD = 26 * left, maxT = (26 + 21) * left;
    const st = stable(s), D = st.drivers, T = st.teams;
    if (!D.length) return ''; // before the season's first race there is nothing at stake yet (Mark, 20 Dec 2026)
    let mine = ''; try { mine = localStorage.getItem(myDriverKey) || ''; } catch { }
    const lowest = pts => { const i = P.findIndex(p => p <= pts); return i < 0 ? 'outside the points' : i === 0 ? 'any position' : 'P' + (i + 1) + ' or lower'; };
    const finale = left === 1;
    // title fight (drivers)
    const L = D[0], rivals = D.slice(1).filter(d => d.points + maxD >= L.points);
    let title;
    if (!rivals.length) title = '<p class="d2-stake-big">' + flag(L.name) + dLink(L.name) + ' is already champion.</p>';
    else title = '<p class="d2-stake-lead">' + flag(L.name) + dLink(L.name) + ' leads on <b>' + L.points + '</b>. ' + (rivals.length === 1 ? 'Only ' + dn(rivals[0].name) + sheText(L.name, ' can still catch him.') : rivals.length + ' drivers can still catch him.') + '</p>' +
      rivals.map(c => {
        let line = '';
        if (finale) {
          const gap = c.points + 26 - L.points, cbWins = c.wins + 1 > L.wins; // a level finish goes to countback: most wins first
          const allowed = cbWins ? gap : gap - 1;
          line = allowed < 0 ? 'can no longer win the title on points.' : 'needs to win in ' + esc(nx.event) + ', with ' + dn(L.name) + ' scoring ' + (allowed === 0 ? 'no points' : allowed + ' point' + (allowed === 1 ? '' : 's') + ' or fewer') + ' (' + lowest(allowed) + ').';
        } else line = 'is ' + (L.points - c.points) + ' behind with ' + maxD + ' points still available.';
        return '<div class="d2-stake-row' + (c.name === mine || L.name === mine ? ' me' : '') + '" style="--c:' + colour(c.team) + '"><i></i><span>' + flag(c.name) + dLink(c.name) + ' <em>' + c.points + ' pts · ' + (L.points - c.points) + ' behind</em><br>' + line + '</span></div>';
      }).join('') +
      (finale ? '<p class="d2-note">Level on points is settled on countback: most wins, then most second places, and so on. Wins this season: ' + [L, ...rivals].map(d => dn(d.name) + ' ' + d.wins).join(', ') + '.</p>' : '');
    // constructors
    const TL = T[0], trivals = T.slice(1).filter(t => t.points + maxT >= TL.points);
    const ttitle = !trivals.length ? '<p class="d2-stake-big">' + esc(TL.name) + ' are already constructors\' champions.</p>' :
      '<p class="d2-stake-lead"><a class="hub-team" href="' + teamUrl(TL.name, s) + '" style="color:' + colour(TL.name) + '">' + esc(TL.name) + '</a> lead on <b>' + TL.points + '</b>.</p>' +
      trivals.map(t => { const gap = TL.points - t.points; return '<div class="d2-stake-row" style="--c:' + colour(t.name) + '"><i></i><span><a class="hub-team" href="' + teamUrl(t.name, s) + '" style="color:' + colour(t.name) + '">' + esc(t.name) + '</a> <em>' + t.points + ' pts · ' + gap + ' behind</em><br>' + (finale ? (t.wins > TL.wins + 1 ? 'need to outscore ' + esc(TL.name) + ' by ' + gap + ' or more in ' + esc(nx.event) + '. Level on points goes their way on countback (wins: ' + esc(t.name) + ' ' + t.wins + ', ' + esc(TL.name) + ' ' + TL.wins + ').' : 'need to outscore ' + esc(TL.name) + ' by ' + (gap + 1) + ' or more in ' + esc(nx.event) + '. By exactly ' + gap + ' leaves them level, settled on countback (wins so far: ' + esc(t.name) + ' ' + t.wins + ', ' + esc(TL.name) + ' ' + TL.wins + ').') : 'can still close the gap: ' + maxT + ' points still available per team.') + '</span></div>'; }).join('');
    // Home (Mark, 11 Dec 2026): the title fight in one card
    if (raceWeekOnly === 'home' && left > 3) return ''; // Home: only for the last three races (31 Dec 2026: after Round 1 it listed all 19 drivers)
    if (raceWeekOnly === 'home') return card((finale ? 'Title decider · ' : 'Title fight · ') + esc(nx.event), '<div class="d2-td"><div><h3 class="d2-wd-h">Drivers</h3>' + title + '</div><div><h3 class="d2-wd-h">Constructors</h3>' + ttitle + '</div></div>', more('#standings/' + s, 'What\'s at stake'));
    // every driver: the highest and lowest place still possible
    const range = D.filter(d => d.points > 0).map((d, i) => {
      const best = 1 + D.filter(o => o !== d && o.points > d.points + maxD).length;
      const worst = i + 1 + D.slice(i + 1).filter(o => o.points + maxD >= d.points).length;
      return '<div class="d2-row rr' + (d.name === mine ? ' me' : '') + '" data-href="' + driverUrl(d.name) + '"><span class="d2-pos' + (i ? '' : ' g') + '">' + (i + 1) + '</span><i style="--c:' + colour(d.team) + '"></i><span class="d2-name">' + flag(d.name) + dLink(d.name) + '<small>' + d.points + ' pts</small></span><span class="d2-gap">' + (best === worst ? 'P' + best + ' locked' : 'P' + best + ' to P' + worst) + '</span><b class="d2-pts">' + d.points + '</b></div>';
    });
    // shown at the top of Standings in race week (Mark, 10 Dec)
    return '<div class="d2-stakes-head"><span class="d2-tab p">What\'s at stake</span>' + tflag(nx.event) + '<b>' + esc(nx.event) + '</b><span>Round ' + nx.round + (finale ? ' · Season finale' : ' · ' + left + ' races left') + ' · ' + shortUk(nx.start) + ' · ' + countdown(nx.start) + '</span></div>' +
      '<div class="hub-grid two d2-stakes">' + card('Drivers\' title', title) + card('Constructors\' title', ttitle) + '</div>' +
      '<details class="hub-card d2-range"><summary><h2>Where every driver can finish</h2>' + (() => { const i = D.findIndex(d => d.name === mine && d.points > 0); if (i < 0) return ''; const d = D[i], best = 1 + D.filter(o => o !== d && o.points > d.points + maxD).length, worst = i + 1 + D.slice(i + 1).filter(o => o.points + maxD >= d.points).length; return '<span class="d2-range-me">You: ' + (best === worst ? 'P' + best + ' locked' : 'P' + best + ' to P' + worst) + '</span>'; })() + '<i class="d2-open"></i></summary><div class="d2-rows full">' + range.join('') + '</div><p class="d2-note">Highest and lowest championship place still possible on points. Level on points is settled on countback.</p></details>';
  }
  // Team page (Mark, 10 Dec): Home format
  // Team v team (FreshOJ, 14 Dec 2026: "like a team vs team"): both teams' numbers, then all four drivers compared
  function teamVsHub(ta, tb, s) {
    s = Number(s) || current; ta = normTeam(ta); tb = normTeam(tb);
    const st = stable(s), A = st.teams.find(x => x.name === ta), B = st.teams.find(x => x.name === tb);
    if (!A || !B || ta === tb) return null;
    const rowsOf = t => DB.results.filter(r => r.season === s && r.round >= 1 && normTeam(r.team) === t && r.constructorEligible !== false);
    const races = DB.races.filter(r => r.season === s && r.round >= 1);
    const sum = t => { const rs = rowsOf(t.name), f = rs.filter(fin); return { t, c: colour(t.name), pos: st.teams.indexOf(t) + 1, pts: t.points, wins: f.filter(r => r.position === 1).length, pod: f.filter(r => r.position <= 3).length,
      poles: races.filter(r => rs.some(x => x.round === r.round && x.driver === r.pole)).length, best: f.length ? Math.min(...f.map(r => r.position)) : null, dnf: rs.filter(r => !fin(r)).length,
      ahead: 0 }; };
    const a = sum(A), b = sum(B);
    for (const r of races) { const ba = rowsOf(ta).filter(x => x.round === r.round && fin(x)).map(x => x.position), bb = rowsOf(tb).filter(x => x.round === r.round && fin(x)).map(x => x.position);
      if (!ba.length && !bb.length) continue; const ma = ba.length ? Math.min(...ba) : 99, mb = bb.length ? Math.min(...bb) : 99; if (ma < mb) a.ahead++; else if (mb < ma) b.ahead++; }
    const line = (k, va, vb, low) => { const w = va == null || vb == null || va === vb ? 0 : (low ? va < vb : va > vb) ? 1 : 2;
      return '<div class="d2-vs"><b class="' + (w === 1 ? 'w' : '') + '" style="--c:' + a.c + '">' + (va ?? '-') + '</b><span>' + k + '</span><b class="' + (w === 2 ? 'w' : '') + '" style="--c:' + b.c + '">' + (vb ?? '-') + '</b></div>'; };
    const others = st.teams.filter(t => t.name !== ta).map(t => '<option value="' + esc(t.name) + '"' + (t.name === tb ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('');
    const pick = '<form class="d2-compare" onchange="location.hash=\'#teamvs/\'+encodeURIComponent(\'' + esc(ta) + '\')+\'/\'+encodeURIComponent(this.b.value)+\'/' + s + '\'"><span class="hub-team">' + logo(ta) + esc(ta) + '</span><span>vs</span><select name="b" aria-label="Team to compare">' + others + '</select></form>';
    const drivers = [...new Set([...A.drivers, ...B.drivers])];
    const group = drivers.length >= 2 ? (groupHub(drivers.slice(0, 5), String(s)) || '') : '';
    return pageHead('<a href="' + teamUrl(ta, s) + '">' + esc(ta) + '</a>', 'Team v team', 'Season ' + s + ' · constructors\' numbers (reserve drives not counted)', pick) +
      card(logo(ta) + esc(ta) + ' <small class="d2-vsx">vs</small> ' + logo(tb) + esc(tb), line('Championship position', 'P' + a.pos, 'P' + b.pos) + line('Points', a.pts, b.pts) + line('Wins', a.wins, b.wins) + line('Podiums', a.pod, b.pod) + line('Poles', a.poles, b.poles) +
        line('Best finish', a.best ? 'P' + a.best : null, b.best ? 'P' + b.best : null) + line('Races with the higher car', a.ahead, b.ahead) + line('Did not finish', a.dnf, b.dnf)) +
      (group ? group.replace(/<div class="hub-page-head">[\s\S]*?<\/form><\/div>/, '<h2 class="d2-h2">The drivers</h2>') : '');
  }
  function teamHub(team, s) {
    team = normTeam(team); s = Number(s) || current;
    const st = stable(s), t = st.teams.find(x => x.name === team);
    // before this season's first race: the team's line-up for this season, not last season's page (Mark, 2 Jan 2027: see what you want to see)
    if (!t && s === current && typeof currentRoster !== 'undefined') { const line = currentRoster.filter(r => r.team && normTeam(r.team) === team && /full-time|race/.test(r.role || 'full-time')); if (line.length) {
      const first = upcomingRaces.find(u => u.season === current && u.round >= 1 && u.round < 90), prev = seasons.filter(y => y < current && stable(y).teams.some(x => x.name === team)).sort((a, b) => b - a)[0];
      return '<div class="hub-page-head"><div class="hub-crumbs"><a href="#standings">Standings</a></div><h1>' + logo(team) + esc(team) + '</h1><p class="muted">Season ' + current + (first ? ' · starts ' + new Date(first.start).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' }) + ' in ' + esc(first.event) : '') + '</p>' +
        '<div class="hub-actions">' + (prev ? '<a class="hub-btn" href="#team/' + encodeURIComponent(team) + '/' + prev + '">Season ' + prev + '</a>' : '') + '<a class="hub-btn" href="#standings">Standings</a></div></div>' +
        card('Season ' + current + ' line-up', '<div class="d2-lineup13" style="--c:' + colour(team) + '">' + line.map(r => '<a href="' + driverUrl(r.name) + '">' + (r.country ? '<img class="flag" src="assets/flags/' + esc(r.country) + '.png" alt="" width="22" height="15">' : '') + '<b>' + esc(r.name) + '</b><span>#' + (r.number ?? '') + '</span></a>').join('') + '</div>');
    } }
    if (!t) return null;
    const pos = st.teams.indexOf(t) + 1, ahead = st.teams[pos - 2], behind = st.teams[pos];
    const rows = DB.results.filter(r => r.season === s && r.round >= 1 && normTeam(r.team) === team && r.constructorEligible !== false);
    const ds = [...t.drivers].map(n => { const rs = rows.filter(r => r.driver === n); const fins = rs.filter(fin).map(r => r.position); return { n, rs, pts: rs.reduce((a, r) => a + (Number(r.points) || 0), 0), best: fins.length ? Math.min(...fins) : null }; }).sort((a, b) => b.pts - a.pts || b.rs.length - a.rs.length);
    const podiums = rows.filter(r => fin(r) && r.position <= 3).length;
    // reserve drives for this team (Mark, 11 Dec 2026): drivers' points only, not counted for the team
    const resRows = DB.results.filter(r => r.season === s && r.round >= 1 && normTeam(r.team) === team && r.constructorEligible === false);
    const reserves = [...new Set(resRows.map(r => r.driver))].map(n => { const rs = resRows.filter(r => r.driver === n).sort((a, b) => a.round - b.round); return '<li>' + flag(n) + dLink(n) + ' <span class="muted">' + rs.map(r => 'R' + r.round).join(', ') + ' · ' + rs.reduce((a, r) => a + (Number(r.points) || 0), 0) + ' pts</span></li>'; });
    const resNote = reserves.length ? '<p class="d2-note"><b>Reserve drives</b> (drivers\' points only, not counted for the team):</p><ul class="d2-note d2-reserves">' + reserves.join('') + '</ul>' : '';
    const tSeasons = seasons.filter(y => stable(y).teams.some(x => x.name === team));
    const stat = (k, v) => '<div><small>' + k + '</small><b>' + v + '</b></div>';
    const drow = d => '<div class="d2-row tm" data-href="' + driverUrl(d.n) + '"><span class="d2-pos">' + (t.points ? Math.round(100 * d.pts / t.points) + '%' : '') + '</span><i style="--c:' + colour(team) + '"></i><span class="d2-name">' + flag(d.n) + dLink(d.n) + (stable(s).drivers.find(x => x.name === d.n)?.leftPfrl ? ' ' + LEFT : '') + '<small>' + d.rs.length + ' starts</small></span><span class="d2-gap">' + (d.best ? 'Best P' + d.best : 'No finish') + '</span><b class="d2-pts">' + d.pts + '</b></div>';
    let h2h = '';
    if (ds.length >= 2) {
      const [a, b] = ds; let wa = 0, wb = 0;
      for (const r of a.rs) { const o = b.rs.find(x => x.round === r.round); if (!o || (!fin(r) && !fin(o))) continue; (fin(r) ? r.position : 100) < (fin(o) ? o.position : 100) ? wa++ : wb++; }
      h2h = card('Head-to-head', '<p class="d2-h2h">' + flag(a.n) + dLink(a.n) + ' <b>' + wa + '–' + wb + '</b> ' + flag(b.n) + dLink(b.n) + '</p><p class="d2-note">Races both started; the higher classified driver scores.</p>', more('#rivalry/' + encodeURIComponent(a.n) + '/' + encodeURIComponent(b.n) + '/' + s, 'Full head-to-head'));
    }
    const rounds = [...new Set(rows.map(r => r.round))].sort((x, y) => x - y);
    const byRound = rounds.map(rd => { const race = DB.races.find(r => r.season === s && r.round === rd) || { season: s, round: rd, event: '' };
      const res = rows.filter(r => r.round === rd).sort((a, b) => (fin(a) ? a.position : 99) - (fin(b) ? b.position : 99));
      return '<div class="d2-rr"><span class="d2-rd">R' + rd + '</span><a class="d2-rr-name" href="' + raceUrl(race) + '">' + tflag(race.event) + esc(articleRaceNames?.[s + '-' + rd] || race.event) + '</a><span class="d2-rr-res">' + res.map(r => '<span>' + esc(dn(r.driver)) + ' <b class="' + (fin(r) ? (r.position <= 3 ? 'p' + r.position : '') : 'd2-dnf') + '">' + (fin(r) ? 'P' + r.position : esc(r.status)) + '</b></span>').join('') + '</span><b class="d2-pts">' + res.reduce((a, r) => a + (Number(r.points) || 0), 0) + '</b></div>'; });
    return '<div class="hub-page-head hub-driver-head" style="--c:' + colour(team) + '"><div class="hub-crumbs"><a href="#standings/' + s + '">Standings</a></div><h1>' + logo(team) + esc(team) + '</h1><p class="muted">P' + pos + ' in Season ' + s + ' · ' + t.points + ' pts' + (ahead ? ' · ' + (ahead.points - t.points) + ' behind ' + esc(ahead.name) : '') + (behind ? ' · ' + (t.points - behind.points) + ' ahead of ' + esc(behind.name) : '') + '</p>' + (tSeasons.length > 1 ? chips(tSeasons.map(y => [teamUrl(team, y), 'Season ' + y]), 'Season ' + s) : '') + (st.teams.length > 1 ? '<div class="hub-actions"><a class="hub-btn" href="#teamvs/' + encodeURIComponent(team) + '/' + encodeURIComponent((ahead || behind).name) + '/' + s + '">Compare with another team</a></div>' : '') + '</div>' +
      '<div class="hub-statrow">' + stat('Position', 'P' + pos) + stat('Points', t.points) + stat('Wins', t.wins) + stat('Podiums', podiums) + stat('Drivers', ds.length) + stat('Starts', rows.length) + '</div>' +
      '<div class="hub-grid two"><div>' + card('Drivers', '<div class="d2-rows full">' + ds.map(drow).join('') + '</div><p class="d2-note">% = share of the team\'s points.</p>' + resNote) + h2h + '</div>' +
      card('Race by race', '<div class="d2-rrs">' + byRound.join('') + '</div>') + '</div>';
  }
  // ---------- the remaining pages in the Home format (Mark, 10 Dec) ----------
  // a driver's team now: from the Season roster as soon as the team draw is saved, else their last race (Mark, 31 Dec 2026:
  // Compare still showed Watson at Mercedes after the draw put him at Haas)
  const teamIn = (n, y) => { if (!y || y >= current) { const e = rosterOf(n); if (e) { const t = rosterTeam(e); if (t) return t; if (/reserve/.test(e.role || '')) return 'Reserve'; } }
    const r = DB.results.filter(x => x.driver === n && (!y || x.season <= y)).sort((a, b) => b.season - a.season || b.round - a.round)[0]; return r ? normTeam(r.team) : ''; };
  const nm = n => driverNames.includes(n) ? flag(n) + dLink(n) : esc(n || '-');
  const pageHead = (crumb, title, sub, extra) => '<div class="hub-page-head">' + (crumb ? '<div class="hub-crumbs">' + crumb + '</div>' : '') + '<h1>' + title + '</h1>' + (sub ? '<p class="muted">' + sub + '</p>' : '') + (extra || '') + '</div>';
  // a list of rows like Home's driver list
  // long tables show their first ten rows with a "Show all" button (Mark, 11 Dec 2026); the button goes after the table
  const top10 = n => n > 10 ? '<button type="button" class="hub-btn d2-more10" data-more10>Show all ' + n + '</button>' : '';
  document.addEventListener('click', e => { const b = e.target.closest('[data-more10]'); if (!b) return; const card = b.closest('.hub-card'); card.classList.toggle('all10'); b.dataset.all ||= b.textContent; b.textContent = card.classList.contains('all10') ? 'Show top 10' : b.dataset.all; });
  const listRows = (items, cls) => '<div class="d2-rows full ' + (cls || '') + '">' + items.map(x => '<div class="d2-row lr' + (x.t ? ' lgd' : '') + (x.me ? ' me' : '') + '"' + (x.href ? ' data-href="' + x.href + '"' : '') + '><span class="d2-pos' + (x.pos === 1 ? ' g' : '') + '">' + (x.pos ?? '') + '</span>' + (x.t ? '<span class="d2-lg">' + logo(x.t) + '</span>' : '') + '<i style="--c:' + (x.c || 'var(--d2-edge)') + '"></i><span class="d2-name">' + x.name + (x.sub ? '<small>' + x.sub + '</small>' : '') + '</span><span class="d2-gap">' + (x.mid || '') + '</span><b class="d2-pts">' + (x.end ?? '') + '</b></div>').join('') + '</div>';
  const myD = () => { try { return localStorage.getItem(myDriverKey) || ''; } catch { return ''; } };

  // Circuit
  function circuitHub(name) {
    name = DB.races.find(x => x.event.toLowerCase() === String(name).toLowerCase())?.event || name; // #circuit/shanghai works as well as #circuit/Shanghai
    const races = DB.races.filter(x => x.event === name && x.round !== 0).sort((a, b) => b.season - a.season || b.round - a.round);
    // a circuit PFRL hasn't raced at yet but is on the calendar, e.g. Canada for Pre-season 1 (Mark, 20 Dec 2026)
    const allUp = [...(typeof upcomingRaces !== 'undefined' ? upcomingRaces : []), ...(typeof preSeasonRaces !== 'undefined' ? preSeasonRaces : [])];
    const roundName = u => u.round > 90 ? 'Pre-season ' + (u.round - 90) : 'Round ' + u.round;
    if (!races.length) {
      const nx = allUp.filter(u => u.event.toLowerCase() === String(name).toLowerCase() && Date.parse(u.start) > Date.now() - 3 * 3600e3).sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
      if (!nx) return null;
      name = nx.event; const slug0 = name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), ms = Math.max(0, Date.parse(nx.start) - Date.now());
      return '<div class="hub-crumbs d2-ccrumb"><a href="#races">Calendar</a> · <a href="#races/all">Every circuit</a></div>' +
        '<section class="hub-card d2-chero d2-next"><div class="d2-chero-top"><span class="d2-tab p">Next race</span><h1 class="d2-chero-name">' + tflag(name) + esc(name) + '</h1><span class="d2-count"><b>' + Math.floor(ms / 864e5) + '</b><small>days</small> <b>' + Math.floor(ms % 864e5 / 36e5) + '</b><small>hrs</small></span></div>' +
        '<div class="d2-sub">' + new Date(nx.start).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK · Season ' + nx.season + ' ' + roundName(nx) + (nx.round > 90 ? ' · No championship points' : '') + '</div>' +
        '<div class="d2-chero-body"><div class="d2-cstats"><p class="muted" style="margin:0">No PFRL race here in our results, which go back to Season ' + Math.min(...DB.races.map(r => r.season)) + '. Results and records will show after this one.</p></div>' +
        '<img class="d2-chero-map" src="assets/tracks/' + slug0 + '.png" alt="' + esc(name) + ' track map" onerror="this.remove()"></div></section>';
    }
    const res = DB.results.filter(x => x.event === name && x.round !== 0), mine = myD();
    const by = {};
    for (const r of res) { const d = by[r.driver] ||= { n: r.driver, starts: 0, wins: 0, pods: 0, poles: 0, pts: 0, q: null, l: null }; d.starts++; d.pts += r.points || 0; if (fin(r) && r.position === 1) d.wins++; if (fin(r) && r.position <= 3) d.pods++; if (Number.isFinite(r.qlap) && r.qlap > 0 && (d.q == null || r.qlap < d.q)) d.q = r.qlap; if (Number.isFinite(r.bestlap) && r.bestlap > 0 && (d.l == null || r.bestlap < d.l)) d.l = r.bestlap; }
    // poles, fastest laps and Driver of the Day per driver at this circuit (Mark, 11 Dec 2026)
    const whoIn = (rc, n) => n && raceRows(rc).find(x => x.driver === n || dn(x.driver) === n || x.driver.replace(/\d+$/, '') === n)?.driver;
    for (const rc of races) {
      const rows = raceRows(rc), fl = rc.fastestLapDriver || rows.filter(x => x.bestlap > 0).sort((a, b) => a.bestlap - b.bestlap)[0]?.driver;
      const pole = whoIn(rc, rc.pole), f = whoIn(rc, fl), dd = whoIn(rc, rc.dotd || rc.gameDotd);
      if (by[pole]) by[pole].poles++; if (by[f]) by[f].fls = (by[f].fls || 0) + 1; if (by[dd]) by[dd].dotd = (by[dd].dotd || 0) + 1;
    }
    // order: most wins, then most podiums, then the best qualifying lap here (Mark, 11 Dec 2026)
    const ds = Object.values(by).sort((a, b) => b.wins - a.wins || b.pods - a.pods || (a.q || 1e9) - (b.q || 1e9));
    const q = ds.filter(d => d.q).sort((a, b) => a.q - b.q)[0], l = ds.filter(d => d.l).sort((a, b) => a.l - b.l)[0];
    const mostWins = ds.filter(d => d.wins).sort((a, b) => b.wins - a.wins || b.pts - a.pts)[0];
    // circuit page (Mark, 11 Dec 2026): one card per race, then driver records and fastest laps side by side
    const who = (n, team, cls) => { const t = team && normTeam(team); return '<span class="d2-who' + (cls ? ' ' + cls : '') + '">' + (t ? '<span class="d2-nt" title="' + esc(t) + '">' + logo(t) + '<i style="--c:' + colour(t) + '"></i></span>' : '') + nm(n) + '</span>'; };
    const raceCard = rc => {
      const rows = raceRows(rc), w = rows.find(x => x.position === 1 && fin(x)), row = n => n && rows.find(x => x.driver === n || dn(x.driver) === n);
      const fast = rc.fastestLapDriver ? { driver: rc.fastestLapDriver, bestlap: rc.fastestLap } : rows.filter(x => x.bestlap > 0).sort((a, b) => a.bestlap - b.bestlap)[0];
      const pr = row(rc.pole), dd = row(rc.dotd || rc.gameDotd), fr = row(fast?.driver);
      const line = (k, r, extra, cls) => r ? '<div class="d2-cc-line"><small>' + k + '</small>' + who(r.driver, r.team, cls) + (extra ? '<b class="' + (cls || '') + '">' + extra + '</b>' : '') + '</div>' : '';
      return '<div class="d2-cc"><div class="d2-cc-head"><span class="d2-tab">Season ' + rc.season + ' · Round ' + rc.round + '</span>' + WETS(rc) + (rc.date ? '<em>' + ukDate(rc.date) + '</em>' : '') + (rc.entries ? '<em>' + rc.entries + ' entries</em>' : '') + '</div>' +
        line('Winner', w, '', 'gold') + line('Pole', pr, pr?.qlap ? lapTime(pr.qlap) : '', 'purple') + line('Fastest lap', fr, fast?.bestlap ? lapTime(fast.bestlap) : '', 'purple') + line('Driver of the Day', dd, '', '') + '<a class="d2-cc-more" href="' + raceUrl(rc) + '">Full result →</a></div>';
    };
    const stat = (k, v, n) => '<div><small>' + k + '</small><b>' + v + '</b>' + (n ? '<span class="d2-stat-who">' + nm(n) + '</span>' : '') + '</div>';
    const podc = i => i < 3 ? ' p' + (i + 1) : '';
    // the top of the page is a big version of the Home "Next race" card: name, next date and countdown, big track map (Mark, 11 Dec 2026)
    const up = allUp.filter(u => u.event === name && Date.parse(u.start) > Date.now()).sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
    const left = up ? (() => { const ms = Date.parse(up.start) - Date.now(), d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return '<span class="d2-count"><b>' + d + '</b><small>days</small> <b>' + h + '</b><small>hrs</small></span>'; })() : '';
    const when = up ? new Date(up.start).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK · Season ' + up.season + ' ' + roundName(up) + (up.format ? ' · ' + esc(up.format) : '') : '';
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return '<div class="hub-crumbs d2-ccrumb"><a href="#races">Calendar</a> · <a href="#races/all">Every circuit</a></div>' +
      '<section class="hub-card d2-chero' + (up ? ' d2-next' : '') + '"><div class="d2-chero-top"><span class="d2-tab' + (up ? ' p' : '') + '">' + (up ? 'Next race' : 'Circuit') + '</span><h1 class="d2-chero-name">' + tflag(name) + esc(name) + '</h1>' + left + '</div>' +
      '<div class="d2-sub">' + (when ? when + ' · ' : '') + races.length + ' PFRL race' + (races.length === 1 ? '' : 's') + ' here, last in Season ' + races[0].season + '</div>' +
      '<div class="d2-chero-body"><div class="d2-cstats">' + stat('Races', races.length) + stat('Most wins', mostWins ? mostWins.wins : '-', mostWins?.n) + stat('Best qualifying lap', q ? lapTime(q.q) : '-', q?.n) + stat('Best race lap', l ? lapTime(l.l) : '-', l?.n) + '</div>' +
      '<img class="d2-chero-map" src="assets/tracks/' + slug + '.png" alt="' + esc(name) + ' track map" onerror="this.remove()"></div></section>' +
      card('Every race here', '<div class="d2-ccs">' + races.map(raceCard).join('') + '</div>') +
      card('Driver records here', top10(ds.length) + tbl('hub-trk top10', ['Pos', 'Driver', 'Starts', 'Wins', 'Podiums', 'Poles', 'Fastest laps', 'DOTD', 'Pts'], ds.map((d, i) => '<tr' + (d.n === mine ? ' class="me"' : '') + '><td class="pos' + podc(i) + '">' + (i + 1) + '</td><td>' + nm(d.n) + '</td><td class="n">' + d.starts + '</td><td class="n">' + d.wins + '</td><td class="n">' + d.pods + '</td><td class="n' + (d.poles ? ' pu' : '') + '">' + d.poles + '</td><td class="n' + (d.fls ? ' pu' : '') + '">' + (d.fls || 0) + '</td><td class="n' + (d.dotd ? ' go' : '') + '">' + (d.dotd || 0) + '</td><td class="n b">' + d.pts + '</td></tr>'))) +
      card('Fastest laps here', top10(ds.filter(d => d.q || d.l).length) + tbl('hub-laps top10', ['Pos', 'Driver', 'Qual', 'Race'], ds.filter(d => d.q || d.l).sort((a, b) => (a.q || 1e9) - (b.q || 1e9)).map((d, i) => '<tr' + (d.n === mine ? ' class="me"' : '') + '><td class="pos">' + (i + 1) + '</td><td>' + nm(d.n) + '</td><td class="n' + (d === q ? ' best' : '') + '">' + lapTime(d.q) + '</td><td class="n' + (d === l ? ' best' : '') + '">' + lapTime(d.l) + '</td></tr>')));
  }

  // Positions gained
  function gainedHub(s) {
    s = Number(s) || current; const mine = myD();
    const rows = DB.results.filter(r => r.season === s && r.round >= 1 && fin(r) && Number.isFinite(r.grid) && r.grid > 0);
    const by = {};
    for (const r of rows) { const d = by[r.driver] ||= { n: r.driver, races: 0, tot: 0, big: null }; const g = r.grid - r.position; d.races++; d.tot += g; if (!d.big || g > d.big.g) d.big = { g, r }; }
    const ds = Object.values(by).sort((a, b) => b.tot - a.tot || b.tot / b.races - a.tot / a.races);
    return pageHead('<a href="#explore">More</a>', 'Positions gained', 'Season ' + s + ' · places gained from grid to finish, classified finishes only', seasonChips('overtaking', s)) +
      card('Season ' + s, listRows(ds.map((d, i) => ({ pos: i + 1, href: driverUrl(d.n), me: d.n === mine, c: colour(teamIn(d.n, s)), t: teamIn(d.n, s), name: flag(d.n) + dLink(d.n), sub: d.races + ' races · avg ' + (d.tot / d.races >= 0 ? '+' : '') + (d.tot / d.races).toFixed(1), mid: d.big && d.big.g > 0 ? 'Best +' + d.big.g + ' · ' + tflag(d.big.r.event) + esc(articleRaceNames?.[s + '-' + d.big.r.round] || d.big.r.event) : '', end: (d.tot > 0 ? '+' : '') + d.tot }))) + '<p class="d2-note">Starting grid minus finishing position. DNFs and missing grids are left out. This is not a count of on-track overtakes.</p>');
  }

  // Rivalry: any two drivers
  // driver lists: Current drivers first, then Previous drivers (Mark, 14 Dec 2026)
  // this season's drivers; before Round 1 that's the season roster (23 Dec 2026)
  const nowDrivers = () => { const r = new Set(DB.results.filter(x => x.season === current).map(x => x.driver)); if (!r.size && typeof currentRoster !== 'undefined') for (const e of currentRoster) if (e.role !== 'commentator') { const f = String(e.name).toLowerCase().replace(/[^a-z0-9]/g, ''); r.add(Object.keys(reg).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === f) || e.name); } return r; };
  const groupedOpts = (sel, hide) => { const cur = nowDrivers(), all = driverNames.slice().sort((x, y) => dn(x).localeCompare(dn(y))).filter(n => n === sel || !hide.includes(n));
    const o = n => '<option value="' + esc(n) + '"' + (n === sel ? ' selected' : '') + '>' + esc(dn(n)) + '</option>';
    return '<optgroup label="Current drivers">' + all.filter(n => cur.has(n)).map(o).join('') + '</optgroup><optgroup label="Previous drivers">' + all.filter(n => !cur.has(n)).map(o).join('') + '</optgroup>'; };
  // Compare up to five drivers (Mark, 14 Dec 2026: "you should be able to add up to 5 drivers and it be clear")
  // #group/<a>|<b>|<c>/<season or all>. Two drivers also get the full head-to-head page.
  function groupHub(list, scope) {
    let ds = [...new Set(list.filter(n => driverNames.includes(n)))].slice(0, 5);
    const blank = list.includes('') && ds.length < 5; // "+ Add a driver" opens an empty box: choose a driver (Mark, 14 Dec 2026)
    if (ds.length < 2) return null;
    // the same totals as each driver's page and the records (Season 12 Round 0 counts for career totals)
    const rows = DB.results.filter(x => (x.round !== 0 || x.season === 12) && (scope === 'all' || String(x.season) === String(scope)));
    const races = DB.races.filter(r => r.round !== 0 && (scope === 'all' || String(r.season) === String(scope)));
    const st = ds.map(n => { const r = rows.filter(x => x.driver === n), m = metrics(r, races, n), f = r.filter(fin), q = r.filter(x => Number.isFinite(x.qual));
      return { n, c: colour(teamIn(n, scope === 'all' ? undefined : Number(scope))), m, best: f.length ? Math.min(...f.map(x => x.position)) : null, avgF: f.length ? f.reduce((a, x) => a + x.position, 0) / f.length : null,
        avgQ: q.length ? q.reduce((a, x) => a + x.qual, 0) / q.length : null, ppr: r.length ? (m.points / r.length) : null }; });
    const enc = encodeURIComponent, url = (l, sc = scope) => '#group/' + l.map(enc).join('|') + '/' + enc(String(sc));
    const names = driverNames.slice().sort((x, y) => dn(x).localeCompare(dn(y)));
    // the picker: one box per driver, each without the others; add one (up to 5) or remove one (down to 2)
    setTimeout(() => { const f = document.getElementById('grpForm'); if (!f) return;
      f.onchange = () => { const v = [...f.querySelectorAll('select')].map(s => s.value).filter(Boolean); location.hash = url(v); };
      f.onclick = e => { const x = e.target.closest('[data-rm]'), add = e.target.closest('[data-add]');
        if (x) { e.preventDefault(); location.hash = url(ds.filter((_, i) => i !== +x.dataset.rm)); }
        if (add) { e.preventDefault(); location.hash = url([...ds, '']); } }; }, 0);
    const box = (n, i) => '<span class="d2-grp-slot" style="--c:' + colour(teamIn(n, scope === 'all' ? undefined : Number(scope))) + '"><select aria-label="Driver ' + (i + 1) + '">' + groupedOpts(n, ds) + '</select>' + (ds.length > 2 ? '<button type="button" data-rm="' + i + '" aria-label="Remove ' + esc(dn(n)) + '">×</button>' : '') + '</span>';
    const picker = '<form id="grpForm" class="d2-grp-pick">' + ds.map(box).join('') + (blank ? '<span class="d2-grp-slot" style="--c:#3a3a42"><select aria-label="Choose a driver"><option value="" selected>Choose a driver</option>' + groupedOpts('', ds) + '</select></span>' : '') + (ds.length < 5 && !blank ? '<button type="button" class="hub-btn" data-add="1">+ Add a driver</button>' : '<span class="muted">Up to 5 drivers</span>') + '</form>';
    const scopes = [['all', 'All seasons'], ...seasons.filter(y => DB.races.some(r => r.season === y)).map(y => [String(y), 'Season ' + y])];
    // the stats table: best in each row in bold with the team colour
    const row = (label, val, fmtv, better) => { const v = st.map(val), ok = v.filter(x => x != null), top = ok.length ? (better === 'low' ? Math.min(...ok) : Math.max(...ok)) : null;
      return '<tr><th>' + label + '</th>' + st.map((s, i) => '<td class="n' + (v[i] != null && v[i] === top && ok.length > 1 && (better !== 'high' || top > 0) ? ' best' : '') + '" style="--c:' + s.c + '">' + (v[i] == null ? '-' : fmtv ? fmtv(v[i]) : v[i]) + '</td>').join('') + '</tr>'; };
    const head = '<tr><th></th>' + st.map(s => '<th class="d2-grp-h" style="--c:' + s.c + '">' + flag(s.n) + '<a href="' + driverUrl(s.n) + '">' + esc(dn(s.n)) + '</a><small>' + esc(teamIn(s.n, scope === 'all' ? undefined : Number(scope)) || '') + '</small></th>').join('') + '</tr>';
    const table = '<div class="hub-tablewrap"><table class="hub-table d2-grp">' + '<thead>' + head + '</thead><tbody>' +
      row('Races', s => s.m.starts, null, 'high') + row('Wins', s => s.m.wins, null, 'high') + row('Podiums', s => s.m.podiums, null, 'high') + row('Poles', s => s.m.poles, null, 'high') +
      row('Driver of the day', s => s.m.dotd, null, 'high') + row('Points', s => s.m.points, fmt, 'high') + row('Points per race', s => s.ppr, x => x.toFixed(1), 'high') +
      row('Best finish', s => s.best, x => 'P' + x, 'low') + row('Average finish', s => s.avgF, x => x.toFixed(1), 'low') + row('Average qualifying', s => s.avgQ, x => x.toFixed(1), 'low') + row('Did not finish', s => s.m.dnf, null, 'low') +
      '</tbody></table></div><p class="d2-note">Bold is the best in each row. Averages count classified finishes only.</p>';
    // who finished ahead of whom, in races both started
    const byRace = n => new Map(rows.filter(x => x.driver === n).map(x => [x.season + '-' + x.round, x]));
    const maps = Object.fromEntries(ds.map(n => [n, byRace(n)]));
    const ahead = (a, b) => { let k = 0, t = 0; for (const [key, x] of maps[a]) { const y = maps[b].get(key); if (!y) continue; const xa = fin(x) ? x.position : 99, yb = fin(y) ? y.position : 99; if (xa === 99 && yb === 99) continue; t++; if (xa < yb) k++; } return [k, t]; };
    const matrix = '<div class="hub-tablewrap"><table class="hub-table d2-grp d2-grp-m"><thead><tr><th>Finished ahead of →</th>' + st.map(s => '<th class="d2-grp-h" style="--c:' + s.c + '">' + esc(dn(s.n)) + '</th>').join('') + '</tr></thead><tbody>' +
      st.map(a => '<tr><th style="--c:' + a.c + '" class="d2-grp-rh">' + esc(dn(a.n)) + '</th>' + st.map(b => { if (a.n === b.n) return '<td class="n muted">-</td>'; const [k, t] = ahead(a.n, b.n); return '<td class="n' + (t && k * 2 > t ? ' best' : '') + '" style="--c:' + a.c + '">' + (t ? k + ' of ' + t : '-') + '</td>'; }).join('') + '</tr>').join('') +
      '</tbody></table></div><p class="d2-note">Read across: how many of the races they both started each driver finished ahead.</p>';
    const two = ds.length === 2 ? '<a class="hub-btn primary" href="#rivalry/' + enc(ds[0]) + '/' + enc(ds[1]) + '/' + enc(String(scope)) + '">Race by race head-to-head</a>' : '';
    return pageHead('<a href="#drivers">Drivers</a>', 'Compare drivers', 'Pick up to five drivers. Bold shows who leads each stat.', picker) +
      '<div class="hub-chips">' + scopes.map(([k, l]) => '<a href="' + url(ds, k) + '"' + (String(scope) === k ? ' aria-current="page" class="on"' : '') + '>' + l + '</a>').join('') + '</div>' +
      card('Numbers', table) + card('Head to head', matrix) + (two ? '<div class="hub-actions">' + two + '</div>' : '');
  }
  function rivalryHub(a, b, scope) {
    if (a && a === b) { const other = driverNames.find(n => n !== a); if (other) { history.replaceState(null, '', location.pathname + location.search + '#rivalry/' + encodeURIComponent(a) + '/' + encodeURIComponent(other) + '/' + encodeURIComponent(scope ?? 'all')); b = other; } }
    if (!driverNames.includes(a) || !driverNames.includes(b)) return null;
    const rows = DB.results.filter(x => x.round !== 0 && (scope === 'all' || String(x.season) === String(scope)));
    const A = rows.filter(x => x.driver === a), B = new Map(rows.filter(x => x.driver === b).map(x => [x.season + '-' + x.round, x]));
    const pairs = A.map(x => [x, B.get(x.season + '-' + x.round)]).filter(p => p[1]).sort((p, q) => q[0].season - p[0].season || q[0].round - p[0].round);
    let aq = 0, bq = 0, ar = 0, br = 0, ap = 0, bp = 0;
    for (const [x, y] of pairs) { if (Number.isFinite(x.qual) && Number.isFinite(y.qual)) x.qual < y.qual ? aq++ : bq++; if (fin(x) && fin(y)) x.position < y.position ? ar++ : br++; else if (fin(x)) ar++; else if (fin(y)) br++; ap += x.points || 0; bp += y.points || 0; }
    const ca = colour(teamIn(a)), cb = colour(teamIn(b));
    const line = (k, va, vb, more) => '<div class="d2-vs"><b class="' + (va > vb ? 'w' : '') + '" style="--c:' + ca + '">' + va + '</b><span>' + k + '</span><b class="' + (vb > va ? 'w' : '') + '" style="--c:' + cb + '">' + vb + '</b></div>';
    const scopes = [['all', 'All seasons'], ...seasons.map(y => [String(y), 'Season ' + y])];
    // wins, podiums, poles, DOTD and best finish in the races they shared (Mark, 11 Dec 2026)
    const extra = () => { const cnt = (i, f) => pairs.filter(p => f(p[i], p)).length, rc = p => DB.races.find(r => r.season === p[0].season && r.round === p[0].round) || {};
      const best = i => Math.min(99, ...pairs.filter(p => fin(p[i])).map(p => p[i].position)), ba = best(0), bb = best(1);
      return line('Wins', cnt(0, x => fin(x) && x.position === 1), cnt(1, x => fin(x) && x.position === 1)) + line('Podiums', cnt(0, x => fin(x) && x.position <= 3), cnt(1, x => fin(x) && x.position <= 3)) +
        line('Poles', cnt(0, (x, p) => rc(p).pole === a), cnt(1, (x, p) => rc(p).pole === b)) + line('Driver of the day', cnt(0, (x, p) => (rc(p).dotd || rc(p).gameDotd) === a), cnt(1, (x, p) => (rc(p).dotd || rc(p).gameDotd) === b)) +
        '<div class="d2-vs"><b class="' + (ba < bb ? 'w' : '') + '" style="--c:' + ca + '">' + (ba < 99 ? 'P' + ba : '-') + '</b><span>Best finish</span><b class="' + (bb < ba ? 'w' : '') + '" style="--c:' + cb + '">' + (bb < 99 ? 'P' + bb : '-') + '</b></div>'; };
    const ahead = (x, y) => fin(x) && (!fin(y) || x.position < y.position);
    const res = r => fin(r) ? '<b class="' + (r.position <= 3 ? 'p' + r.position : '') + '">P' + r.position + '</b>' : '<b class="d2-dnf">' + esc(r.status) + '</b>';
    const names = driverNames.slice().sort((x, y) => dn(x).localeCompare(dn(y))), opt = (sel, not) => groupedOpts(sel, [not]); // a driver can't be compared with himself (FreshOJ, 14 Dec 2026)
    const picker = '<form class="d2-compare" onsubmit="event.preventDefault();location.hash=\'#rivalry/\'+encodeURIComponent(this.a.value)+\'/\'+encodeURIComponent(this.b.value)+\'/' + esc(String(scope)) + '\'"><select name="a" aria-label="First driver" onchange="this.form.requestSubmit()">' + opt(a, b) + '</select><span>vs</span><select name="b" aria-label="Second driver" onchange="this.form.requestSubmit()">' + opt(b, a) + '</select><a class="hub-btn" href="#group/' + encodeURIComponent(a) + '|' + encodeURIComponent(b) + '|/' + esc(String(scope)) + '">+ Add a driver</a></form>';
    return pageHead('<a href="#drivers">Drivers</a>', 'Compare drivers', '', picker) + pageHead('', flag(a) + '<a href="' + driverUrl(a) + '" style="color:' + ca + '">' + esc(dn(a)) + '</a> <small class="d2-vsx">vs</small> ' + flag(b) + '<a href="' + driverUrl(b) + '" style="color:' + cb + '">' + esc(dn(b)) + '</a>', pairs.length + ' races together', chips(scopes.map(([k, l]) => ['#rivalry/' + encodeURIComponent(a) + '/' + encodeURIComponent(b) + '/' + k, l]), (scopes.find(x => x[0] === String(scope)) || scopes[0])[1])) +
      (pairs.length ? '<div class="hub-grid two"><div>' + card('Head to head', line('Ahead in qualifying', aq, bq) + line('Ahead at the finish', ar, br) + line('Points in these races', ap, bp) + extra()) + '</div>' +
      card('Race by race', '<div class="d2-rrs">' + pairs.map(([x, y]) => '<div class="d2-rr vs"><span class="d2-rd">S' + x.season + ' R' + x.round + '</span><a class="d2-rr-name" href="' + raceUrl(x) + '">' + tflag(x.event) + esc(articleRaceNames?.[x.season + '-' + x.round] || x.event) + '</a><span class="d2-rr-res"><span' + (ahead(x, y) ? ' class="ahead"' : '') + '>' + esc(dn(a)) + ' ' + res(x) + '</span><span' + (ahead(y, x) ? ' class="ahead"' : '') + '>' + esc(dn(b)) + ' ' + res(y) + '</span></span></div>').join('') + '</div>') + '</div>' : card('No races together', '<p class="muted">These two drivers have not raced each other' + (scope === 'all' ? '' : ' in this season') + '.</p>'));
  }

  // Pages whose numbers come from the older code: keep the numbers, show them in Home's rows
  function rankRows(list, cls) {
    const mine = myD();
    return listRows([...list.querySelectorAll('.rank-row')].map(r => { const href = r.getAttribute('href') || '', n = decodeURIComponent(href.split('/')[1] || ''); return { pos: Number(r.querySelector('.rank-pos')?.textContent) || r.querySelector('.rank-pos')?.textContent, href, me: n === mine, c: colour(teamIn(n)), name: flag(n) + '<a class="hub-driver" href="' + driverUrl(n) + '">' + esc(dn(n)) + '</a>', sub: esc(r.querySelector('.rank-person small')?.textContent || ''), end: r.querySelector('.rank-score')?.innerHTML || '' }; }), cls);
  }

  // Medals (Mark, 15 Dec 2026): the collection is judged against each driver's own results, so everyone can complete it;
  // Legends (wins, poles, podiums and other grid-based feats) sit on top and are not part of the set
  function medalData(n) {
    const rows = DB.results.filter(x => x.driver === n && (x.round !== 0 || x.season === 12)), races = DB.races.filter(x => x.round !== 0 || x.season === 12);
    const stats = achievementData(rows, races, n), sp = specialAchievements(rows, races, n), first = rows.slice().sort((a, b) => a.season - b.season || a.round - b.round)[0];
    const tiers = t => t.thresholds.filter(v => stats[t.kind] >= v).length;
    const col = achievementTracks.filter(t => !t.legend), leg = achievementTracks.filter(t => t.legend);
    const colSp = specialAchievementDefs.filter(d => !d.legend), legSp = specialAchievementDefs.filter(d => d.legend);
    const got = (first ? 1 : 0) + col.reduce((a, t) => a + tiers(t), 0) + colSp.filter(d => sp.has(d.id)).length;
    const total = 1 + col.length * 5 + colSp.length;
    const legends = leg.reduce((a, t) => a + tiers(t), 0) + legSp.filter(d => sp.has(d.id)).length, legTotal = leg.length * 5 + legSp.length;
    return { rows, races, stats, sp, first, col, leg, colSp, legSp, got, total, legends, legTotal, tiers };
  }
  const TIER = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];
  function achievementsHub(n) {
    if (!driverNames.includes(n)) return null;
    const m = medalData(n), when = x => '<a href="' + raceUrl(x) + '">S' + x.season + ' R' + x.round + ' ' + esc(x.event) + '</a>';
    const track = t => { const v = m.stats[t.kind], k = m.tiers(t), next = t.thresholds[k];
      return '<div class="md-track"><div class="md-th"><span class="md-ico">' + t.icon + '</span><div><b>' + esc(t.title) + '</b><small>' + esc(t.description) + '</small></div><b class="md-v">' + fmt(Math.round(v * 100) / 100) + '</b></div>' +
        '<div class="md-pips">' + t.thresholds.map((th, i) => '<span class="md-pip t' + i + (i < k ? ' on' : '') + '" title="' + TIER[i] + ': ' + th + '"><b>' + TIER[i] + '</b><small>' + th + '</small></span>').join('') + '</div>' +
        '<small class="md-next">' + (next != null ? fmt(Math.round((next - v) * 100) / 100) + ' to ' + TIER[k] : 'All five levels done') + '</small></div>'; };
    const tile = d => { const x = m.sp.get(d.id); return '<div class="md-tile' + (x ? ' on' : '') + '"><span class="md-ico">' + d.icon + '</span><b>' + esc(d.name) + '</b><small>' + esc(d.desc) + '</small><em>' + (x ? when(x) : 'Not yet') + '</em></div>'; };
    const tiles = list => list.slice().sort((a, b) => !!m.sp.get(b.id) - !!m.sp.get(a.id)).map(tile).join('');
    const pct = Math.round(m.got / m.total * 100);
    return pageHead('<a href="' + driverUrl(n) + '">' + esc(dn(n)) + '</a>', flag(n) + esc(dn(n)) + ' · medals', 'Your medals are judged against your own results, so every driver can collect the full set. Legends are the big feats on top.') +
      '<section class="hub-card md-sum"><div><b class="md-big">' + m.got + '<small> / ' + m.total + '</small></b><span>medals collected</span></div><div class="md-bar"><i style="width:' + pct + '%"></i></div><div class="md-leg"><b>' + m.legends + '</b><span>Legends</span></div></section>' +
      card('Your medals', '<div class="md-tile md-first' + (m.first ? ' on' : '') + '"><span class="md-ico">🏎</span><b>First race</b><small>Start your first PFRL race</small><em>' + (m.first ? when(m.first) : 'Not yet') + '</em></div>' +
        '<h3 class="d2-wd-h">Career levels</h3><div class="md-tracks">' + m.col.map(track).join('') + '</div>' +
        '<h3 class="d2-wd-h">Medals</h3><div class="md-grid">' + tiles(m.colSp) + '</div>') +
      card('Legends', '<p class="muted">The big feats: wins, poles, podiums and more. Not needed to complete the set.</p><div class="md-tracks">' + m.leg.map(track).join('') + '</div><div class="md-grid">' + tiles(m.legSp) + '</div>');
  }
  function leaderboardHub() {
    const mine = (() => { try { return localStorage.getItem(myDriverKey) || ''; } catch { return ''; } })();
    const list = driverNames.map(n => ({ n, m: medalData(n) })).filter(x => x.m.rows.length).sort((a, b) => b.m.got - a.m.got || b.m.legends - a.m.legends || dn(a.n).localeCompare(dn(b.n)));
    const total = list[0]?.m.total || 0;
    return pageHead('<a href="#explore">More</a>', 'Medals', 'Every driver can collect the full set of ' + total + ': they are judged against your own results. Legends are counted separately.') +
      card('Every driver', '<div class="md-board">' + list.map((x, i) => '<a class="md-row' + (x.n === mine ? ' me' : '') + '" href="#achievements/' + encodeURIComponent(x.n) + '" style="--c:' + colour(teamIn(x.n)) + '"><span class="md-pos">' + (i + 1) + '</span><span class="md-who">' + flag(x.n) + '<b>' + esc(dn(x.n)) + '</b></span><span class="md-bar"><i style="width:' + Math.round(x.m.got / x.m.total * 100) + '%"></i></span><b class="md-n">' + x.m.got + '<small>/' + x.m.total + '</small></b><span class="md-l">' + (x.m.legends ? x.m.legends + ' Legend' + (x.m.legends === 1 ? '' : 's') : '') + '</span></a>').join('') + '</div>');
  }
  function progressHub(s) {
    const box = legacy('#progress/' + s), panel = box.querySelector('.prog-wrap')?.closest('.panel'); if (!panel) return null;
    panel.querySelector('.archive-links')?.remove();
    return pageHead('<a href="#standings/' + s + '">Standings</a>', 'Points progression', 'Season ' + s + ' · points after each round', seasonChips('progress', s)) + '<section class="hub-card d2-prog">' + panel.innerHTML + '</section>';
  }


  // Records (Mark, 10 Dec): one page, three tabs
  function recordsPage(tab, y) {
    const box = document.createElement('div');
    if (tab === 'sheet') setTimeout(fillSheet, 0);
    box.innerHTML = tab === 'sheet' ? '<div class="hub-page-head"></div><div id="sheetBox"><p class="muted">Loading…</p></div>' : tab === 'gained' ? gainedHub(y) : tab === 'achievements' ? (leaderboardHub() || '') : records();
    const head = box.querySelector('.hub-page-head'), seasonsRow = tab === 'gained' ? head?.querySelector('.hub-chips')?.outerHTML || '' : '';
    head?.remove();
    box.querySelectorAll('.hub-chips a').forEach(a => { const m = /^#overtaking\/(\d+)/.exec(a.getAttribute('href') || ''); if (m) a.setAttribute('href', '#records/gained/' + m[1]); });
    const tabs = [['#standings/all', 'Career totals', 'career'], ['#records/gained', 'Positions gained', 'gained'], ['#records/achievements', 'Medals', 'achievements']];
    const sub = { career: 'Career totals for every current PFRL driver and staff member, across every recorded season. Tap a heading to sort.', gained: 'Places gained from grid to finish, classified finishes only.', achievements: 'Every driver can collect the full set: medals are judged against your own results. Legends are counted separately.', sheet: 'Every PFRL driver ever, from the league\'s own sheet, going back before Season 10.' }[tab];
    // navigation (Mark, 11 Dec 2026): records live under Standings, as its All-time records tab
    return '<div class="hub-page-head"><h1>Standings</h1>' + seasonChips('standings', -1, [['#standings/all', 'All-time records']]).replace('href="#standings/all"', 'href="#standings/all" aria-current="page"') + '<div class="d2-subtabs">' + chips(tabs.map(t => [t[0], t[1]]), (tabs.find(t => t[2] === tab) || tabs[0])[1]) + '</div><p class="muted">' + sub + '</p>' + seasonsRow.replace(/#overtaking\//g, '#records/gained/') + '</div>' + box.innerHTML;
  }
  // All-time records: the same totals as each driver's page
  function records() {
    // only current drivers and staff (Mark, 16 Dec 2026: "anyone not currently in the drivers or staff lists shouldn't be here"):
    // everyone who raced in the latest season and hasn't left, plus the staff list
    const STAFF = ['Ash', 'Anxst', 'Watson', 'Frobo', 'Schumi', 'FreshOJ', 'PFRL-Lobster', 'Big Wootz'];
    const latest = Math.max(...DB.races.map(r => r.season)), reg = (typeof DRIVERS !== 'undefined' && DRIVERS.drivers) || {};
    const inLatest = new Set(DB.results.filter(r => r.season === latest).map(r => r.driver));
    // once the next season's roster exists, "current" means on that roster (23 Dec 2026: Percival showed before Season 13)
    const flatN = x => String(x).toLowerCase().replace(/[^a-z0-9]/g, ''), onRoster = typeof currentRoster !== 'undefined' && currentRoster.length ? new Set(currentRoster.flatMap(e => [flatN(e.name), flatN(e.id)])) : null;
    const isCurrent = n => !reg[n]?.left && (onRoster ? onRoster.has(flatN(n)) || onRoster.has(flatN(dn(n))) || (reg[n]?.aliases || []).some(a => onRoster.has(flatN(a))) : inLatest.has(n)) || STAFF.includes(dn(n));
    const races = DB.races.filter(x => x.round !== 0);
    const rows = driverNames.map(n => ({ n, m: metrics(DB.results.filter(r => r.driver === n && (r.round !== 0 || r.season === 12)), races, n) }))
      .filter(x => x.m.starts && isCurrent(x.n)).map(x => (x.t5 = x.m.finish.filter(f => f.position <= 5).length, x.t10 = x.m.finish.filter(f => f.position <= 10).length, x))
      // order: wins, then podiums, then poles (Mark, 16 Dec 2026), then top 5s, top 10s and points
      .sort((a, b) => b.m.wins - a.m.wins || b.m.podiums - a.m.podiums || b.m.poles - a.m.poles || b.t5 - a.t5 || b.t10 - a.t10 || b.m.points - a.m.points || dn(a.n).localeCompare(dn(b.n)));
    return '<div class="hub-page-head"><h1>Records</h1><p class="muted">Career totals for every PFRL driver, across every recorded season.</p></div>' +
      card('All-time', tbl('hub-records', ['#', 'Driver', 'Starts', 'Wins', 'Podiums', 'Poles', 'Top 5', 'Top 10', 'DOTD', 'Pts'], rows.map((x, i) =>
        '<tr><td class="pos">' + (i + 1) + '</td><td>' + flag(x.n) + dLink(x.n) + '</td><td class="n">' + x.m.starts + '</td><td class="n">' + x.m.wins + '</td><td class="n">' + x.m.podiums + '</td><td class="n">' + x.m.poles + '</td><td class="n">' + x.t5 + '</td><td class="n">' + x.t10 + '</td><td class="n">' + x.m.dotd + '</td><td class="n b">' + fmt(x.m.points) + '</td></tr>')));
  }
  // the Home picture card: add the official race graphics, shuffle everything, and cycle (Mark, 16 Dec 2026)
  async function fillShuffle(last) {
    const card = document.getElementById('d2Shuffle'); if (!card || card.dataset.filled) return; card.dataset.filled = '1';
    const j = await fetch('/p/race-graphics.json').then(r => r.ok ? r.json() : null).catch(() => null), items = j?.items || [];
    // graphics of the latest race that has any (usually the one just raced)
    const pick = items.filter(x => last && x.season === last.season && x.round === last.round), use = pick.length ? pick : items.filter(x => last && items[0] && x.season === last.season && x.season === items[0].season && x.round === items[0].round); // never an old season's graphics on Home (Mark, 1 Jan 2027)
    const imgs = [...card.querySelectorAll('img')];
    const phone = matchMedia('(max-width:760px)').matches && imgs.length; // graphics are too small on a phone: photos only there (Mark, 1 Jan 2027)
    for (const g of phone ? [] : use) { const im = document.createElement('img'); im.className = 'd2-next'; im.loading = 'lazy'; im.alt = ''; im.src = '/p/graphic/' + g.id; im.dataset.kind = 'graphic'; im.dataset.caption = g.caption + ' · S' + g.season + ' R' + g.round; imgs.push(im); }
    if (!imgs.length) { // nothing yet anywhere: the card still shows, inviting the first photo (never an empty space)
      const im = document.createElement('img'); im.src = 'assets/brand/banner.jpg'; im.alt = ''; im.dataset.kind = 'graphic'; im.dataset.empty = '1'; im.dataset.caption = 'Race graphics and photos show here after each race. Add yours.'; imgs.push(im); }
    for (let k = imgs.length - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [imgs[k], imgs[r]] = [imgs[r], imgs[k]]; } // shuffle
    const add = card.querySelector('.d2-addphoto'); imgs.forEach((im, k) => { im.classList.toggle('on', !k); im.classList.toggle('d2-next', !!k); if (!k) im.loading = 'eager'; card.insertBefore(im, add); });
    card.hidden = false; if (imgs.length > 1) card.dataset.cycle = ''; showShuffle(card, imgs[0]);
  }
  function showShuffle(card, n) {
    const tab = card.querySelector('.d2-cap .d2-tab'), cap = card.querySelector('.d2-capt'), cr = card.querySelector('.d2-cap small'), g = n.dataset.kind === 'graphic';
    if (tab) { tab.textContent = g ? 'Race graphics' : 'Race photos'; tab.classList.toggle('gold', !g); }
    if (cap) cap.textContent = n.dataset.caption || ''; if (cr) cr.textContent = n.dataset.credit ? 'Photo: ' + n.dataset.credit : '';
    card.classList.toggle('is-graphic', g);
  }
  // step through the pictures: arrows, swipe, keyboard, and by itself every 3.5 s (paused a while after you step by hand)
  let shufHold = 0;
  function stepShuffle(card, by, hand) {
    const imgs = [...card.querySelectorAll('img')]; if (imgs.length < 2) return;
    const i = Math.max(0, imgs.findIndex(x => x.classList.contains('on'))), n = imgs[(i + by + imgs.length) % imgs.length];
    if (!hand && (!n.complete || !n.naturalWidth)) { n.loading = 'eager'; return; }
    n.loading = 'eager'; imgs[(i + 2 * by + imgs.length) % imgs.length].loading = 'eager'; // the one after is ready too
    imgs[i].classList.remove('on'); n.classList.add('on'); showShuffle(card, n); if (hand) shufHold = Date.now() + 10000;
  }
  if (!window.__pfrlShuf) window.__pfrlShuf = setInterval(() => {
    if (document.hidden || Date.now() < shufHold || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = document.querySelector('#d2Shuffle[data-cycle]'); if (card) stepShuffle(card, 1, false);
  }, 3500);
  document.addEventListener('click', e => { const b = e.target.closest('.d2-shuf-btn'); if (!b) return; e.stopPropagation(); e.preventDefault(); const card = b.closest('#d2Shuffle'); if (card) stepShuffle(card, b.classList.contains('prev') ? -1 : 1, true); }, true);
  document.addEventListener('keydown', e => { const card = e.target.closest?.('#d2Shuffle'); if (!card || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); stepShuffle(card, e.key === 'ArrowLeft' ? -1 : 1, true); });
  { let x0 = null; document.addEventListener('touchstart', e => { x0 = e.target.closest('#d2Shuffle') ? e.touches[0].clientX : null; }, { passive: true });
    document.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, card = e.target.closest('#d2Shuffle'); x0 = null; if (card && Math.abs(dx) > 40) { stepShuffle(card, dx < 0 ? 1 : -1, true); card.dataset.swiped = '1'; setTimeout(() => delete card.dataset.swiped, 400); } }, { passive: true }); }
  // tap the card: a photo opens the race photos; a graphic opens full size
  document.addEventListener('click', e => { const card = e.target.closest('#d2Shuffle'); if (!card || e.target.closest('a') || card.dataset.swiped) return;
    const n = card.querySelector('img.on'); if (!n) return;
    if (n.dataset.empty) { location.href = '/photos'; return; }
    if (n.dataset.kind === 'photo' && card.dataset.key) openMedia(card.dataset.key, Number(n.dataset.i) || 0); else window.open(n.src, '_blank', 'noopener'); });
  // Every circuit, once
  function circuitsPage() {
    const list = [...new Set(DB.races.map(r => r.event))].map(c => { const rr = DB.races.filter(r => r.event === c).sort((a, b) => b.season - a.season || b.round - a.round); return { c, n: rr.length, last: rr[0] }; })
      .sort((a, b) => b.last.season - a.last.season || b.last.round - a.last.round);
    return '<div class="hub-page-head"><h1>Circuits</h1><p class="muted">Winners, poles and driver records at every PFRL track.</p></div>' +
      (() => { let me_ = ''; try { me_ = localStorage.getItem(myDriverKey) || ''; } catch { }
        const nxt = upcomingRaces.filter(u => !DB.races.some(r => r.season === u.season && r.round === u.round)).sort((a, b) => a.season - b.season || a.round - b.round)[0];
        // most wins and your best result at each track (Mark, 11 Dec 2026)
        // best qualifying and race laps at each track (Mark, 15 Dec 2026): the time in purple like F1's timing screens, the driver
        // in the colour of the team they drove for that day
        const bestLap = (c, k) => { const b = DB.results.filter(r => r.event === c && Number(r[k]) > 0).sort((a, b2) => a[k] - b2[k])[0];
          return b ? '<span class="d2-bl"><b class="d2-purple">' + lapTime(b[k]) + '</b> <a href="' + driverUrl(b.driver) + '" style="color:' + colour(normTeam(b.team || '')) + '">' + esc(dn(b.driver)) + '</a> <small>S' + b.season + '</small></span>' : '<span class="muted">-</span>'; };
        // every winner at the track with their wins, most first (Mark, 15 Dec 2026: "most wins section????" was mostly empty,
        // because it only showed when one driver had won there twice)
        const most = c => { const w = {}; DB.races.filter(r => r.event === c && r.winner).forEach(r => w[r.winner] = (w[r.winner] || 0) + 1); const t = Object.entries(w).sort((a, b) => b[1] - a[1] || dn(a[0]).localeCompare(dn(b[0])));
          return t.length ? t.map(([n, k]) => '<span class="d2-wn">' + flag(n) + dLink(n) + (k > 1 ? ' <b>×' + k + '</b>' : '') + '</span>').join('') : '<span class="muted">-</span>'; };
        const mine = c => { const b = DB.results.filter(r => r.driver === me_ && r.event === c && fin(r)).sort((a, b) => a.position - b.position)[0]; const pc = b && b.position <= 3 ? ' p' + b.position : ''; return b ? '<b class="d2-pc' + pc + '">P' + b.position + '</b>' : '<span class="muted">-</span>'; };
        const heads = ['Circuit', 'Races', 'Last held', 'Winners here', 'Best pole time', 'Fastest lap'] /* Last winner dropped: Winners here covers it, and the table fits */.concat(me_ ? ['Your best'] : []);
        return card('Every circuit', tbl('hub-circuits', heads, list.map(x =>
        '<tr' + (nxt && nxt.event === x.c ? ' class="me"' : '') + '><td>' + tflag(x.c) + '<a href="' + circuitUrl(x.c) + '">' + esc(x.c) + '</a>' + (nxt && nxt.event === x.c ? ' <i class="d2-won pole">Next race</i>' : '') + '</td><td class="n">' + x.n + '</td><td><a href="' + raceUrl(x.last) + '">S' + x.last.season + (x.last.round ? ' R' + x.last.round : ' pre-season') + '</a></td><td>' + most(x.c) + '</td><td>' + bestLap(x.c, 'qlap') + '</td><td>' + bestLap(x.c, 'bestlap') + '</td>' + (me_ ? '<td class="n">' + mine(x.c) + '</td>' : '') + '</tr>'))); })();
  }
  // More: one short list, nothing that's already in the menu
  // Commentary booth (Mark, 10 Dec: "a commentators section for them and admins"): everything for the commentary
  // in one place. Public stats only; the menu shows it to commentators and admins (Studio sign-in, one site).
  function boothPage() {
    const nx = nextRace(), s = nx ? nx.season : current, last = DB.races.filter(r => r.season === s).sort((a, b) => b.round - a.round)[0];
    const st = stable(s), lead = st.drivers[0]?.points || 0, ev = nx ? nx.event : last?.event;
    const here = DB.races.filter(r => r.event === ev).sort((a, b) => a.season - b.season || a.round - b.round);
    const winnerOf = r => raceRows(r).find(x => x.position === 1 && fin(x))?.driver;
    const numberOf = n => num(n);
    const lastFive = n => DB.results.filter(x => x.driver === n && x.season === s).sort((a, b) => b.round - a.round).slice(0, 5)
      .map(x => fin(x) ? '<b class="' + (x.position <= 3 ? 'p' + x.position : '') + '">P' + x.position + '</b>' : '<b class="d2-dnf">' + esc(x.status) + '</b>').join(' ');
    const bestHere = n => { const rs = DB.results.filter(x => x.driver === n && x.event === ev && fin(x)); return rs.length ? 'P' + Math.min(...rs.map(x => x.position)) : rs.length === 0 && DB.results.some(x => x.driver === n && x.event === ev) ? 'DNF' : '–'; };
    const podiums = n => DB.results.filter(x => x.driver === n && x.season === s && fin(x) && x.position <= 3).length;
    const rows = st.drivers.map((d, i) => '<tr><td class="pos">' + (i + 1) + '</td><td class="n">' + (numberOf(d.name) ?? '') + '</td><td>' + flag(d.name) + dLink(d.name) + '</td><td>' + tLink(d.team, s) + '</td><td class="n b">' + d.points + '</td><td class="n muted">' + (i ? '−' + (lead - d.points) : 'Leader') + '</td><td class="n">' + d.wins + '</td><td class="n">' + podiums(d.name) + '</td><td class="booth-form">' + lastFive(d.name) + '</td><td class="n">' + bestHere(d.name) + '</td></tr>').join('');
    const fights = titleFights(s, st) + st.drivers.slice(0, 10).map((d, i, a) => i && a[i - 1].points - d.points <= 10 ? '<li>' + flag(a[i - 1].name) + esc(dn(a[i - 1].name)) + ' vs ' + flag(d.name) + esc(dn(d.name)) + ' for P' + i + ': ' + (a[i - 1].points === d.points ? 'level on points' : (a[i - 1].points - d.points) + (a[i - 1].points - d.points === 1 ? ' point' : ' points') + ' apart') + '</li>' : '').join('');
    return '<div class="hub-page-head"><div class="hub-crumbs"><a href="#explore">More</a> · Commentators and admins</div><h1>Comms box</h1><p class="muted">Everything for the commentary on one page. Keep it open on a second screen.</p>' +
      '<div class="hub-actions"><a class="hub-btn primary" href="#booth">Back to the Comms box</a>' + (nx ? '<a class="hub-btn" href="#stakes/' + s + '">What\'s at stake</a>' : '') + '</div></div>' +
      '<div class="hub-grid two"><div>' +
      card(nx ? 'Next race' : 'Last race', '<p class="booth-big">' + tflag(ev) + esc(ev) + '</p><p class="muted">' + (nx ? ukTime(nx.start) + ' · Season ' + nx.season + (nx.round >= 90 ? ' · Pre-season ' + (nx.round - 90) : ' · Round ' + nx.round) + (nx.format ? ' · ' + esc(nx.format) : '') : last ? ukDate(last.date) : '') + '</p>') +
      card('At this track', here.length ? '<ul class="booth-list">' + here.map(r => '<li><a href="' + raceUrl(r) + '">S' + r.season + ' R' + r.round + '</a>: ' + (winnerOf(r) ? flag(winnerOf(r)) + dLink(winnerOf(r)) + ' won' : 'no result') + (r.pole ? ', pole ' + esc(dn(r.pole)) : '') + '</li>').join('') + '</ul>' : '<p class="muted">No PFRL race here in our results (they go back to Season ' + Math.min(...DB.races.map(r => r.season)) + ').</p>') +
      '</div><div>' +
      card('Fights to watch', fights ? '<ul class="booth-list">' + fights + '</ul>' : '<p class="muted">No close fights in the top ten.</p>') +
      '</div></div>' +
      card('Spotter sheet · Season ' + s, '<div class="hub-table-wrap"><table class="hub-table booth-table"><thead><tr><th>#</th><th>No.</th><th>Driver</th><th>Team</th><th>Pts</th><th>Gap</th><th>Wins</th><th>Podiums</th><th>Last five (newest first)</th><th>Best here</th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="d2-note">Gap is to the leader. Best here: best finish at ' + esc(ev || 'this track') + ' in PFRL.</p>');
  }

  // Commentary booth, new (Mark, 14 Dec 2026: "this booth should be amazing... every piece of info you could possibly need
  // for comms"). Brad's Commentator app shows the live race; this page is the story behind every driver. Only real
  // results: every line is worked out from the race data, nothing typed in. Penalty points and bans come from /api/booth.
  function boothNew() {
    const nx = nextRace(), s = nx ? nx.season : current, ev = nx ? nx.event : DB.races.filter(r => r.season === s).sort((a, b) => b.round - a.round)[0]?.event;
    const st = stable(s), lead = st.drivers[0]?.points || 0;
    // season start (Mark, 14 Dec 2026: "when the new season starts… records of previous seasons, new drivers, what numbers they chose"):
    // before the first race the drivers come from the season roster (data/current.js), with each one's PFRL history
    const start = !st.drivers.length;
    const rkey = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const D = !start ? st.drivers : (typeof currentRoster !== 'undefined' ? currentRoster : []).filter(r => r.role !== 'commentator')
      .map(r => { const n = driverNames.find(x => rkey(x) === rkey(r.id) || rkey(dn(x)) === rkey(r.id) || rkey(x) === rkey(r.name)) || r.name;
        const team = r.team ? normTeam(String(r.team).replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())) : /reserve/.test(r.role) ? 'Reserve' : 'Team after the draw';
        return { name: n, team, points: 0, wins: 0, rosterNo: r.number, reserve: /reserve/.test(r.role) }; })
      .sort((a, b) => (a.reserve - b.reserve) || String(a.team).localeCompare(String(b.team)) || (a.rosterNo ?? 99) - (b.rosterNo ?? 99));
    const past = n => { const out = []; for (let y = s - 1; y >= 1; y--) { const t = stable(y), i = t.drivers.findIndex(d => d.name === n); if (i >= 0) out.push({ season: y, pos: i + 1, pts: t.drivers[i].points, team: t.drivers[i].team, wins: t.drivers[i].wins }); } return out; };
    const sres = n => DB.results.filter(x => x.driver === n && x.season === s && x.round >= 1).sort((a, b) => a.round - b.round);
    const all = n => DB.results.filter(x => x.driver === n && (x.round !== 0 || x.season === 12));
    const champRaces = DB.races.filter(x => x.round !== 0);
    const career = n => metrics(all(n), champRaces, n);
    const here = DB.races.filter(r => r.event === ev).sort((a, b) => a.season - b.season || a.round - b.round);
    const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    const pos = x => fin(x) ? 'P' + x.position : esc(x.status || '-');
    const pc = x => fin(x) && x.position <= 3 ? ' p' + x.position : !fin(x) ? ' d2-dnf' : '';
    const roundsLeft = nx ? upcomingRaces.filter(u => u.season === s && !DB.races.some(r => r.season === s && r.round === u.round)).length : 0;
    // ---- per driver facts ----
    const facts = D.map((d, i) => {
      const rs = sres(d.name), c = career(d.name), fins = rs.filter(fin);
      const q = rs.filter(x => Number.isFinite(x.qual)).map(x => x.qual);
      const hereRs = DB.results.filter(x => x.driver === d.name && x.event === ev);
      const bestHere = hereRs.filter(fin).sort((a, b) => a.position - b.position)[0];
      const mate = start || d.reserve ? null : st.drivers.find(o => o.name !== d.name && o.team === d.team && !o.reserve); // reserves aren't team-mates (Mark, 14 Dec 2026: Phwew)
      let h2h = null;
      if (mate) { const mr = sres(mate.name); let a = 0, b = 0; rs.forEach(x => { const y = mr.find(z => z.round === x.round); if (!y) return; const xp = fin(x) ? x.position : 99, yp = fin(y) ? y.position : 99; if (xp < yp) a++; else if (yp < xp) b++; }); h2h = { mate: mate.name, a, b }; }
      let streak = 0; for (let k = rs.length - 1; k >= 0 && fin(rs[k]) && rs[k].points > 0; k--) streak++;
      let pod = 0; for (let k = rs.length - 1; k >= 0 && fin(rs[k]) && rs[k].position <= 3; k--) pod++;
      const gained = rs.filter(x => fin(x) && Number.isFinite(x.grid)).map(x => x.grid - x.position);
      return { d, i, rs, c, fins, avgQ: q.length ? q.reduce((x, y) => x + y, 0) / q.length : null, bestQ: q.length ? Math.min(...q) : null, hereRs, bestHere, h2h, streak, pod,
        dnfs: rs.filter(x => !fin(x)).length, best: fins.length ? Math.min(...fins.map(x => x.position)) : null, gainedTotal: gained.reduce((x, y) => x + y, 0),
        poles: DB.races.filter(r => r.season === s && r.pole === d.name).length, past: start ? past(d.name) : [] };
    });
    // ---- talking points: every line from the data ----
    const tp = [], gridTp = []; // gridTp: season-start headlines also shown under Around the grid (Mark, 22 Dec 2026)
    if (start) {
      const Lx = n => flag(n) + '<b>' + esc(dn(n)) + '</b>';
      const prev = stable(s - 1), champ = prev.drivers[0], tchamp = prev.teams[0];
      if (champ) gridTp.push(Lx(champ.name) + ' starts as reigning champion (Season ' + (s - 1) + ', ' + champ.points + ' points).' + (D.some(d => d.name === champ.name) ? '' : ' He is not on the Season ' + s + ' roster.'));
      if (tchamp) tp.push(esc(tchamp.name) + ' are the reigning teams\' champions.');
      const fresh = facts.filter(f => !f.c.starts).map(f => f.d.name);
      if (fresh.length) gridTp.push('New to PFRL this season: ' + fresh.map(n => '<b>' + esc(dn(n)) + '</b>' + (num(n) != null || D.find(d => d.name === n)?.rosterNo != null ? ' (#' + (num(n) ?? D.find(d => d.name === n).rosterNo) + ')' : '')).join(', ') + '.');
      facts.filter(f => f.past[0] && f.d.team && !/Reserve|after the draw/.test(f.d.team) && normTeam(f.past[0].team) !== f.d.team).forEach(f => tp.push(Lx(f.d.name) + ' moves from ' + esc(f.past[0].team) + ' to ' + esc(f.d.team) + '.'));
      facts.filter(f => f.past.length && f.past[0].season < s - 1).forEach(f => tp.push(Lx(f.d.name) + ' is back: last raced in Season ' + f.past[0].season + '.'));
      const titles = facts.map(f => ({ f, n: f.past.filter(p => p.pos === 1).length })).filter(x => x.n).sort((a, b) => b.n - a.n);
      titles.forEach(x => tp.push(Lx(x.f.d.name) + ' has won ' + plural(x.n, 'PFRL title') + ' (Season ' + x.f.past.filter(p => p.pos === 1).map(p => p.season).reverse().join(', ') + ').'));
      const mostW = facts.filter(f => f.c.wins).sort((a, b) => b.c.wins - a.c.wins)[0]; if (mostW) gridTp.push(Lx(mostW.d.name) + ' has the most PFRL wins on the grid: ' + mostW.c.wins + '.');
      tp.push(...gridTp);
    }
    const L = n => flag(n) + '<b>' + esc(dn(n)) + '</b>';
    if (st.drivers[1]) { const g = lead - st.drivers[1].points, max = roundsLeft * 26; tp.push(L(st.drivers[0].name) + ' leads ' + L(st.drivers[1].name) + ' by ' + plural(g, 'point') + (roundsLeft ? ' with ' + plural(roundsLeft, 'race') + ' left (' + max + ' points still to win)' : '') + '.'); }
    facts.filter(f => f.c.podiums > 0 && f.c.wins === 0).slice(0, 4).forEach(f => tp.push(L(f.d.name) + ' is still chasing a first PFRL win (' + plural(f.c.podiums, 'podium') + ' so far).'));
    here.filter(r => r.winner && facts.some(f => f.d.name === r.winner)).forEach(r => tp.push(L(r.winner) + ' won here in Season ' + r.season + (r.pole && r.pole !== r.winner ? ' (pole: ' + esc(dn(r.pole)) + ')' : r.pole === r.winner ? ' from pole' : '') + '.'));
    const firstHere = facts.filter(f => !f.hereRs.length).map(f => f.d.name);
    if (false) tp.push('First PFRL race at ' + esc(ev) + ' for ' + firstHere.map(n => esc(dn(n))).join(', ') + '.');
    [25, 50, 75, 100].forEach(m => facts.filter(f => f.c.starts === m - 1).forEach(f => tp.push(L(f.d.name) + ' would start PFRL race number ' + m + ' at ' + esc(ev) + '.')));
    [100, 250, 500, 750, 1000].forEach(m => facts.filter(f => f.c.points < m && f.c.points + 26 >= m).forEach(f => tp.push(L(f.d.name) + ' is ' + plural(m - f.c.points, 'point') + ' from ' + m + ' career points.')));
    const bigGain = facts.filter(f => f.gainedTotal > 0).sort((a, b) => b.gainedTotal - a.gainedTotal)[0];
    if (bigGain) tp.push(L(bigGain.d.name) + ' has gained the most places this season: ' + bigGain.gainedTotal + ' from grid to flag.');
    const qKing = facts.filter(f => f.avgQ != null && f.rs.length >= 3).sort((a, b) => a.avgQ - b.avgQ)[0];
    if (qKing) tp.push(L(qKing.d.name) + ' has the best average qualifying this season: ' + qKing.avgQ.toFixed(1) + '.');
    const mostDnf = facts.filter(f => f.dnfs >= 2).sort((a, b) => b.dnfs - a.dnfs)[0];
    if (mostDnf) tp.push(L(mostDnf.d.name) + ' has not finished ' + plural(mostDnf.dnfs, 'race') + ' this season.');
    const closeMates = facts.filter(f => f.h2h && f.d.points >= (st.drivers.find(o => o.name === f.h2h.mate)?.points || 0)).map(f => ({ f, gap: f.d.points - (st.drivers.find(o => o.name === f.h2h.mate)?.points || 0) })).sort((a, b) => a.gap - b.gap)[0];
    if (closeMates && closeMates.gap <= 15) tp.push('Closest team-mates: ' + L(closeMates.f.d.name) + ' and ' + L(closeMates.f.h2h.mate) + ' (' + esc(closeMates.f.d.team) + '), ' + (closeMates.gap ? plural(closeMates.gap, 'point') + ' apart' : 'level on points') + '.');
    // ---- each driver's own story (Mark, 14 Dec 2026: "each driver to feel recognised… finished between P6 and P10 for the last 8 races…
    // he's improved, he's done this"). Only real results; a line shows only when it's true. Short, so it can be read out.
    const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const at = x => ' at ' + esc(x.event) + ' (S' + x.season + ' R' + x.round + ')';
    const awardOf = r => r.dotd || (r.gameDotd && !r.gameDotdExcluded ? r.gameDotd : null);
    const story = f => { const n = f.d.name, out = [];
      const seq = DB.results.filter(x => x.driver === n && x.round >= 1).sort((a, b) => a.season - b.season || a.round - b.round);
      const rs = f.rs, fins = rs.filter(fin);
      // streaks over his last starts, across seasons
      const back = w => w[0].season < s ? ' (back to Season ' + w[0].season + ')' : '';
      const run = ok => { let k = 0; for (let j = seq.length - 1; j >= 0 && ok(seq[j]); j--) k++; return k; };
      const top3 = run(x => fin(x) && x.position <= 3), top5 = run(x => fin(x) && x.position <= 5), top10 = run(x => fin(x) && x.position <= 10), pts = run(x => fin(x) && x.points > 0), fn = run(fin);
      let band = null; for (let k = seq.length; k >= 4; k--) { const w = seq.slice(-k); if (!w.every(fin)) continue; const ps = w.map(x => x.position), lo = Math.min(...ps), hi = Math.max(...ps); if (hi - lo <= 4) { band = { k, lo, hi, w }; break; } }
      if (band && band.hi <= 3 && top3 >= band.k) band = null;
      if (band) out.push(band.lo === band.hi ? 'P' + band.lo + ' in each of his last ' + band.k + ' starts' + back(band.w) + '.' : 'Finished between P' + band.lo + ' and P' + band.hi + ' in each of his last ' + band.k + ' starts' + back(band.w) + '.');
      const w_ = k => seq.slice(-k);
      if (top3 >= 2) out.push('On the podium in each of his last ' + top3 + ' starts' + back(w_(top3)) + '.');
      else if (top5 >= 3) out.push('Top five in each of his last ' + top5 + ' starts' + back(w_(top5)) + '.');
      else if (top10 >= 3 && (!band || top10 > band.k)) out.push('Top ten in each of his last ' + top10 + ' starts' + back(w_(top10)) + '.');
      if (pts >= 3 && pts > Math.max(top10, band ? band.k : 0)) out.push('Points in each of his last ' + pts + ' starts' + back(w_(pts)) + '.');
      if (fn >= 5 && fn > Math.max(pts, top10, band ? band.k : 0)) out.push(fn + ' finishes in a row, no retirements' + back(w_(fn)) + '.');
      if (rs.length >= 3 && rs.every(fin)) out.push('Has finished every race this season (' + rs.length + ' of ' + rs.length + ').');
      else if (rs.length >= 4) { const sc = rs.filter(x => fin(x) && x.points > 0).length; if (sc >= rs.length - 1 && sc >= 3) out.push('Scored points in ' + sc + ' of his ' + rs.length + ' races this season.'); }
      // last time out
      const last = seq[seq.length - 1];
      if (last && fin(last)) out.push('Last time out: P' + last.position + at(last) + (Number.isFinite(last.grid) && last.grid - last.position >= 2 ? ', up ' + (last.grid - last.position) + ' places from P' + last.grid + ' on the grid' : '') + '.');
      // this season
      if (fins.length) { const b = fins.slice().sort((a, c) => a.position - c.position || a.round - c.round)[0], cb = Math.min(...seq.filter(fin).map(x => x.position));
        const earlier = seq.filter(x => fin(x) && (x.season < s || (x.season === s && x.round < b.round)));
        const prevBest = earlier.length ? Math.min(...earlier.map(x => x.position)) : null;
        out.push('Best result this season: P' + b.position + at(b) + (b.position > 1 && b.position === cb && prevBest != null && prevBest > b.position ? ', his best PFRL finish' : b.position > 1 && b.position === cb && prevBest === b.position ? ', equal to his best PFRL finish' : '') + '.'); }
      const wins = fins.filter(x => x.position === 1).length, pods = fins.filter(x => x.position <= 3).length;
      if (wins) out.push(plural(wins, 'win') + (pods > wins ? ' and ' + plural(pods, 'podium') : '') + ' this season.'); else if (pods) out.push(plural(pods, 'podium') + ' this season.');
      // firsts this season
      const firstOf = ok => seq.find(ok);
      [[x => fin(x) && x.position === 1, 'win'], [x => fin(x) && x.position <= 3, 'podium'], [x => fin(x) && x.points > 0, 'points']].some(([ok, w]) => { const x = firstOf(ok); if (x && x.season === s && seq.indexOf(x) > 0) { out.push('Scored his first PFRL ' + w + ' this season: P' + x.position + at(x) + '.'); return true; } return false; });
      const fp = DB.races.filter(r => r.pole === n && r.round >= 1).sort((a, b) => a.season - b.season || a.round - b.round)[0];
      if (fp && fp.season === s) out.push('Took his first PFRL pole this season' + at(fp) + '.');
      // awards this season
      const sr = DB.races.filter(r => r.season === s && r.round >= 1);
      const aw = (pick, w) => { const l = sr.filter(r => pick(r) === n); if (l.length) out.push(w + (l.length > 1 ? ' ' + l.length + ' times' : '') + ' this season (' + l.map(r => esc(r.event)).join(', ') + ').'); };
      aw(awardOf, 'Driver of the day'); aw(r => r.fastestLapDriver, 'Fastest lap'); aw(r => r.mostOvertakes, 'Most overtakes'); aw(r => r.cleanest, 'Cleanest driver'); aw(r => r.pole, 'Pole');
      // climbing
      const climbs = rs.filter(x => fin(x) && Number.isFinite(x.grid)).map(x => ({ x, g: x.grid - x.position })).sort((a, b) => b.g - a.g);
      if (climbs[0] && climbs[0].g >= 4) out.push('Biggest climb this season: P' + climbs[0].x.grid + ' to P' + climbs[0].x.position + at(climbs[0].x) + ' (' + climbs[0].g + ' places).');
      if (f.gainedTotal >= 6) out.push('Has gained ' + f.gainedTotal + ' places from grid to flag this season.');
      // improving
      const fpos = fins.map(x => x.position);
      if (fpos.length >= 6) { const k = Math.min(4, Math.floor(fpos.length / 2)), a = avg(fpos.slice(0, k)), b = avg(fpos.slice(-k)); if (a - b >= 1.5) out.push('Improving: averaged P' + a.toFixed(1) + ' in his first ' + k + ' races this season, P' + b.toFixed(1) + ' in his last ' + k + '.'); }
      const ps = DB.results.filter(x => x.driver === n && x.season === s - 1 && x.round >= 1);
      const pf = ps.filter(fin).map(x => x.position), pq = ps.filter(x => Number.isFinite(x.qual)).map(x => x.qual);
      if (fpos.length >= 3 && pf.length >= 3 && avg(pf) - avg(fpos) >= 1) out.push('Averaging P' + avg(fpos).toFixed(1) + ' at the finish this season, up from P' + avg(pf).toFixed(1) + ' in Season ' + (s - 1) + '.');
      const q = rs.filter(x => Number.isFinite(x.qual)).map(x => x.qual);
      if (q.length >= 3 && pq.length >= 3 && avg(pq) - avg(q) >= 1) out.push('Qualifying P' + avg(q).toFixed(1) + ' on average this season, up from P' + avg(pq).toFixed(1) + ' in Season ' + (s - 1) + '.');
      // best season yet
      if (!start && rs.length) { const pastS = []; for (let y = s - 1; y >= 1; y--) { const t = stable(y), i = t.drivers.findIndex(d => d.name === n); if (i >= 0) pastS.push({ y, pos: i + 1, pts: t.drivers[i].points }); }
        if (pastS.length) { const bp = pastS.slice().sort((a, b) => a.pos - b.pos)[0], mp = pastS.slice().sort((a, b) => b.pts - a.pts)[0];
          if (!f.d.reserve && f.i + 1 < bp.pos) out.push('Running P' + (f.i + 1) + ' in the championship: better than his best season so far (P' + bp.pos + ' in Season ' + bp.y + ').');
          if (f.d.points > mp.pts) out.push('Already his most points in a PFRL season: ' + f.d.points + ' (before this, ' + mp.pts + ' in Season ' + mp.y + ').'); } }
      // wet and dry (Mark, 14 Dec 2026: "my only 4 podiums have come from wet races… things like that should be picked up on")
      const raceOf = x => DB.races.find(r => r.season === x.season && r.round === x.round) || {};
      const wetR = x => ['race', 'both'].includes(raceOf(x).wet), wetQ = x => ['quali', 'both', 'quali-mixed'].includes(raceOf(x).wet);
      const cw = seq.filter(wetR), cd = seq.filter(x => !wetR(x));
      const list = a => a.map(x => esc(x.event) + ' S' + x.season).join(', ');
      const wPods = cw.filter(x => fin(x) && x.position <= 3), dPods = cd.filter(x => fin(x) && x.position <= 3);
      const wWins = wPods.filter(x => x.position === 1), dWins = dPods.filter(x => x.position === 1);
      if (wWins.length >= 2 && !dWins.length) out.push((wWins.length === 2 ? 'Both' : 'All ' + wWins.length) + ' of his PFRL wins came in wet races (' + list(wWins) + ').');
      else if (wWins.length === 1 && !dWins.length) out.push('His only PFRL win came in the wet (' + list(wWins) + ').');
      if (wPods.length >= 2 && !dPods.length) out.push((wPods.length === 2 ? 'Both' : 'All ' + wPods.length) + ' of his PFRL podiums came in wet races (' + list(wPods) + ').');
      else if (wPods.length === 1 && !dPods.length && !wWins.length) out.push('His only PFRL podium came in the wet (' + list(wPods) + ').');
      else if (wPods.length && dPods.length && wPods.length > dPods.length) out.push(wPods.length + ' of his ' + (wPods.length + dPods.length) + ' PFRL podiums came in wet races.');
      const wf = cw.filter(fin).map(x => x.position), df = cd.filter(fin).map(x => x.position);
      if (wf.length >= 2 && df.length >= 3 && avg(df) - avg(wf) >= 2) out.push('Quicker in the wet: averages P' + avg(wf).toFixed(1) + ' in wet races (' + wf.length + '), P' + avg(df).toFixed(1) + ' in the dry.');
      const wq = seq.filter(x => wetQ(x) && Number.isFinite(x.qual)).map(x => x.qual), dq = seq.filter(x => !wetQ(x) && Number.isFinite(x.qual)).map(x => x.qual);
      if (wq.length >= 2 && dq.length >= 3 && avg(dq) - avg(wq) >= 2) out.push('Qualifies better in the wet: P' + avg(wq).toFixed(1) + ' on average in wet qualifying (' + wq.length + '), P' + avg(dq).toFixed(1) + ' in the dry.');
      const cbest = seq.filter(fin).sort((a, b) => a.position - b.position)[0];
      if (cbest && wetR(cbest) && seq.filter(x => fin(x) && x.position === cbest.position).every(wetR) && !wPods.length) out.push('His best PFRL finish, P' + cbest.position + ', came in the wet' + at(cbest) + '.');
      // team-mate
      if (f.h2h && f.h2h.a > f.h2h.b) out.push('Ahead of team-mate ' + esc(dn(f.h2h.mate)) + ' in ' + (f.h2h.b ? f.h2h.a + ' of their ' : 'all ') + (f.h2h.a + f.h2h.b) + ' races together.');
      // career
      const seasons = [...new Set(seq.map(x => x.season))];
      if (seasons.length > 1) out.push(ord(seasons.length + (start && !seasons.includes(s) ? 1 : 0)) + ' PFRL season (raced in ' + seasons.map(y => 'S' + y).join(', ') + ').');
      if (f.c.starts) out.push('Career: ' + plural(f.c.starts, 'start') + ', ' + f.c.points + ' points' + (f.c.wins ? ', ' + plural(f.c.wins, 'win') : '') + (f.c.podiums ? ', ' + plural(f.c.podiums, 'podium') : '') + '.');
      return out.map(t => sheText(n, t)); };
    const mine = f => { const k = '<b>' + esc(dn(f.d.name)) + '</b>'; return story(f).concat(tp.filter(x => x.includes(k))); };
    const general = () => [...gridTp, ...tp.filter(x => !gridTp.includes(x) && !facts.some(f => x.includes('<b>' + esc(dn(f.d.name)) + '</b>')))];
    // talking points: a list of drivers in order; tap a name to open everything about him (Mark, 14 Dec 2026)
    const tpHtml = () => '<div class="bx-story-list">' + (general().length ? '<details class="bx-story" open><summary><b>Around the grid</b><small>' + general().length + '</small></summary><ul class="booth-list">' + general().map(x => '<li>' + x + '</li>').join('') + '</ul></details>' : '') +
      facts.map(f => { const l = mine(f), no = num(f.d.name) ?? f.d.rosterNo; return '<details class="bx-story" data-ci="' + esc(f.d.name) + '" data-no="' + (no ?? '') + '" style="--c:' + colour(f.d.team) + '"><summary>' + (start ? '' : '<span class="bx-pos">P' + (f.i + 1) + '</span>') + (no != null ? '<span class="bx-no">' + no + '</span>' : '') + flag(f.d.name) + '<b>' + esc(dn(f.d.name)) + '</b><small>' + l.length + '</small></summary>' +
        (l.length ? '<ul class="booth-list">' + l.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '<p class="muted">Nothing from the results yet.</p>') + '</details>'; }).join('') + '</div>';
    // talking points in driver order: each line goes with the first driver it names, in championship order (Mark, 14 Dec 2026)
    const tpOrdered = () => tp.map((x, k) => { let at = 999; facts.forEach((f, i) => { const p = x.indexOf('<b>' + esc(dn(f.d.name)) + '</b>'); if (p >= 0 && (at === 999 || p < x.indexOf('<b>' + esc(dn(facts[at].d.name)) + '</b>'))) at = i; }); return { x, at, k }; }).sort((a, b) => a.at - b.at || a.k - b.k).map(o => o.x);
    // ---- at this track (Mark, 14 Dec 2026: "only contains the winners from that race"): every past race here with podium,
    // pole, fastest lap and driver of the day; track records; this season's drivers' best here and who races here for the first time
    const trackHtml = () => {
      if (!here.length) return '<p class="muted">No PFRL race here in our results. They go back to Season ' + Math.min(...DB.races.map(r => r.season)) + ', so check older seasons before saying it\'s a first.</p>'; // (Mark, 22 Dec 2026)
      const rows = r => DB.results.filter(x => x.season === r.season && x.round === r.round);
      const who = n => flag(n) + '<b>' + esc(dn(n)) + '</b>';
      const races = here.slice().reverse().map(r => { const rs = rows(r), pod = rs.filter(x => fin(x) && x.position <= 3).sort((a, b) => a.position - b.position);
        const fl = rs.filter(x => x.bestlap > 0).sort((a, b) => a.bestlap - b.bestlap)[0], pq = rs.find(x => x.qual === 1);
        return '<div class="tk-race"><a href="' + raceUrl(r) + '" class="tk-when">Season ' + r.season + ' · Round ' + r.round + '</a>' +
          '<p>' + (pod.length ? pod.map(x => '<span class="tk-p p' + x.position + '">P' + x.position + '</span> ' + who(x.driver) + ' <small>' + esc(normTeam(x.team)) + '</small>').join('<br>') : 'No result saved') + '</p>' +
          '<p class="tk-meta">' + [r.pole ? 'Pole: ' + who(r.pole) + (pq?.qlap ? ' ' + lapTime(pq.qlap) : '') : '', fl ? 'Fastest lap: ' + who(fl.driver) + ' ' + lapTime(fl.bestlap) : '', r.dotd ? 'Driver of the day: ' + who(r.dotd) : '', r.entries ? r.finished + ' of ' + r.entries + ' finished' : ''].filter(Boolean).join(' · ') + '</p></div>'; }).join('');
      const all = here.flatMap(rows);
      const bq = all.filter(x => x.qlap > 0).sort((a, b) => a.qlap - b.qlap)[0], bl = all.filter(x => x.bestlap > 0).sort((a, b) => a.bestlap - b.bestlap)[0];
      const count = f => { const m = new Map(); all.filter(f).forEach(x => m.set(x.driver, (m.get(x.driver) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]); };
      const wins = count(x => fin(x) && x.position === 1), pods = count(x => fin(x) && x.position <= 3);
      const top = (list, w) => list.length ? list.filter(x => x[1] === list[0][1]).map(x => who(x[0])).join(', ') + ' (' + list[0][1] + ' ' + w + (list[0][1] === 1 ? '' : 's') + ')' : '';
      const recs = [bq ? 'Fastest qualifying lap: ' + who(bq.driver) + ' ' + lapTime(bq.qlap) + ' (S' + bq.season + ')' : '', bl ? 'Fastest race lap: ' + who(bl.driver) + ' ' + lapTime(bl.bestlap) + ' (S' + bl.season + ')' : '', wins.length ? 'Most wins here: ' + top(wins, 'win') : '', pods.length ? 'Most podiums here: ' + top(pods, 'podium') : ''].filter(Boolean);
      const grid = facts.filter(f => f.bestHere).sort((a, b) => a.bestHere.position - b.bestHere.position).slice(0, 6).map(f => '<span data-ci="' + esc(f.d.name) + '" data-no="' + (num(f.d.name) ?? '') + '">' + who(f.d.name) + ' P' + f.bestHere.position + '</span>');
      const fresh = facts.filter(f => !f.hereRs.length).map(f => '<span data-ci="' + esc(f.d.name) + '" data-no="' + (num(f.d.name) ?? '') + '">' + esc(dn(f.d.name)) + '</span>');
      return '<div class="tk-wrap">' + races + '</div>' + (recs.length ? '<h3 class="d2-wd-h">Track records</h3><ul class="booth-list">' + recs.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '') +
        (grid.length ? '<h3 class="d2-wd-h">Best here on this grid</h3><p class="tk-meta">' + grid.join('') + '</p>' : '') + (fresh.length ? '<h3 class="d2-wd-h">First time here since Season ' + Math.min(...DB.races.map(r => r.season)) + '</h3><p class="tk-meta">' + fresh.join('') + '</p>' : '');
    };
    // ---- driver card ----
    const cardOf = f => { const d = f.d, n = d.name, no = num(n) ?? d.rosterNo;
      const last5 = f.rs.slice(-5).reverse().map(x => '<b class="bx-r' + pc(x) + '" title="R' + x.round + ' ' + esc(x.event) + '">' + pos(x) + '</b>').join('');
      return '<article class="bx-card" style="--c:' + colour(d.team) + '" data-name="' + esc(n) + '" data-find="' + esc((dn(n) + ' ' + (no ?? '') + ' ' + d.team).toLowerCase()) + '" data-no="' + (no ?? '') + '">' +
        '<header><button type="button" class="bx-pin" aria-label="Pin to the top">☆</button>' + (start ? '' : '<span class="bx-pos">P' + (f.i + 1) + '</span>') + '<span class="bx-no">' + (no ?? d.rosterNo ?? '') + '</span><img class="bx-helm" data-hid="' + esc(studioId(n)) + '" src="' + STUDIO + '/p/helmet/' + encodeURIComponent(studioId(n)) + '?top" alt="" loading="lazy" onerror="this.remove()"><div class="bx-name"><b>' + flag(n) + esc(dn(n)) + '</b><small>' + (d.reserve && !start ? 'Reserve · drove for ' + esc(d.team) : esc(d.team)) + ' · <span class="bx-open" data-href="' + driverUrl(n) + '">profile</span></small></div>' + (start ? '' : '<b class="bx-pts">' + d.points + '<small>' + (f.i ? '−' + (lead - d.points) : 'leader') + '</small></b>') + '</header>' +
        (start ? '<div class="bx-form">' + (f.c.starts ? f.past.slice(0, 5).map(p => '<b class="bx-r' + (p.pos <= 3 ? ' p' + p.pos : '') + '" title="Season ' + p.season + ': ' + p.pts + ' pts, ' + esc(p.team) + '">S' + p.season + ' P' + p.pos + '</b>').join('') : '<span class="bx-new">New to PFRL</span>') + '</div>' :
        '<div class="bx-form">' + (last5 || '<span class="muted">No races yet</span>') + '</div>') +
        '<dl class="bx-stats">' + (start ? '<div><dt>Season ' + s + '</dt><dd>' + esc(d.team) + '</dd></div>' + (f.past[0] ? '<div><dt>Last season raced</dt><dd>S' + f.past[0].season + ': P' + f.past[0].pos + ', ' + f.past[0].pts + ' pts, ' + esc(f.past[0].team) + '</dd></div>' + '<div><dt>Best season</dt><dd>' + (b => 'P' + b.pos + ' in S' + b.season)(f.past.slice().sort((a, c) => a.pos - c.pos)[0]) + (f.past.some(p => p.pos === 1) ? ' · ' + plural(f.past.filter(p => p.pos === 1).length, 'title') : '') + '</dd></div>' : '') :
        '<div><dt>Season</dt><dd>' + d.wins + 'W · ' + f.rs.filter(x => fin(x) && x.position <= 3).length + ' pod · ' + f.poles + ' pole' + (f.poles === 1 ? '' : 's') + '</dd></div>') +
        (start ? '' : '<div><dt>Best / avg quali</dt><dd>' + (f.best ? 'P' + f.best : '-') + ' · ' + (f.avgQ != null ? f.avgQ.toFixed(1) : '-') + '</dd></div>') + // hidden before the season (Mark, 22 Dec 2026)
        (!here.length ? '' : '<div><dt>At ' + esc(ev || 'this track') + '</dt><dd>' + (f.bestHere ? 'best P' + f.bestHere.position + ' (' + plural(f.hereRs.length, 'race') + ')' : f.hereRs.length ? plural(f.hereRs.length, 'race') + ', no finish' : 'not since S' + Math.min(...DB.races.map(r => r.season))) + '</dd></div>') +
        '<div><dt>Career</dt><dd>' + f.c.starts + ' starts · ' + f.c.wins + 'W · ' + f.c.podiums + ' pod</dd></div>' +
        (f.h2h ? '<div><dt>vs ' + esc(dn(f.h2h.mate)) + '</dt><dd>' + f.h2h.a + '-' + f.h2h.b + ' in races</dd></div>' : '') +
        '<div class="bx-pp" data-pre="' + esc(n) + '"></div><div class="bx-pp" data-pp="' + esc(n) + '"></div></dl>' +
        '<div class="bx-streams" data-sn="' + esc(n) + '" hidden></div>' +
        // this driver's talking points on his own card (Mark, 14 Dec 2026)
        ((m => m.length ? '<details class="bx-cardstory"><summary>Talking points <small>' + m.length + '</small></summary><ul class="bx-cardtp">' + m.map(x => '<li>' + x + '</li>').join('') + '</ul></details>' : '')(mine(f))) + '</article>'; };
    // ---- penalty points and bans, after the page shows ----
    // this season's pre-season races on each card (no points, so not in the stats): Canada P2 from P3 (23 Dec 2026)
    setTimeout(() => { fetch((ONE_SITE ? '' : STUDIO) + '/data/practice-results.json').then(r => r.ok ? r.json() : null).then(j => {
      const races = (j?.races || []).filter(x => x.race?.season === s).sort((a, b) => a.race.round - b.race.round); if (!races.length) return;
      const key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const fill = () => document.querySelectorAll('[data-pre]:not([data-done])').forEach(el => { el.dataset.done = '1'; const n = el.dataset.pre;
        const mine = races.map(x => ({ r: x.race, me: (x.results || []).find(y => key(y.driver) === key(n) || key(y.driver) === key(dn(n))) })).filter(x => x.me);
        el.innerHTML = '<dt>Pre-season</dt><dd>' + (mine.length ? mine.map(({ r, me }) => esc(r.event) + ' ' + (me.status === 'Finished' ? 'P' + me.position : esc(me.status)) + (me.grid ? ' <small>(from P' + me.grid + ')</small>' : '')).join(', ') : '<small>Didn\'t race</small>') + '</dd>'; });
      fill(); document.addEventListener('pfrl-booth-refresh', fill); }).catch(() => { }); }, 0);
    setTimeout(() => { if (!ONE_SITE) return; fetch('/api/booth?season=' + s).then(r => r.ok ? r.json() : null).then(j => { if (!j) return;
      const key = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const fillPP = () => document.querySelectorAll('.bx-pp:not([data-done])').forEach(el => { el.dataset.done = '1'; const n = el.dataset.pp, p = j.penalties.find(x => key(x.driver) === key(n) || key(x.driver) === key(dn(n))), b = j.bans.filter(x => key(x.driver) === key(n) || key(x.driver) === key(dn(n)));
        el.innerHTML = (p ? '<dt>Penalty points</dt><dd>' + p.active + (p.next && p.toNext != null ? ' <small>(' + p.toNext + ' to ' + esc(p.next.toLowerCase()) + ')</small>' : '') + '</dd>' : '') + (b.length ? '<dd class="bx-ban">' + b.map(x => x.type === 'race' ? 'Race ban to serve' : 'Qualifying ban to serve').join(', ') + '</dd>' : ''); });
      fillPP(); document.addEventListener('pfrl-booth-refresh', fillPP);
      const pb = document.getElementById('bxBans'); if (pb) pb.innerHTML = j.bans.length ? j.bans.map(x => '<li><b>' + esc(x.driver) + '</b>: ' + (x.type === 'race' ? 'race ban' : 'qualifying ban') + ' to serve</li>').join('') : '<li class="muted">No bans to serve.</li>'; }).catch(() => { }); }, 0);
    // a tick box at the top: each commentator ticks the parts he wants; saved on this device (Mark, 14 Dec 2026: "a simple box at the top… battles tick, standings tick")
    // once open, each part can be minimised to a thin bar and opened again (Mark, 14 Dec 2026)
    const sec = (key, label, size, html) => '<div class="bx-sec' + (size ? ' ' + size : '') + '" data-sec="' + key + '" data-label="' + esc(label) + '"><button type="button" class="bx-drag" aria-label="Drag to move ' + esc(label) + '" title="Drag to move">⠿</button><button type="button" class="bx-min" aria-label="Minimise ' + esc(label) + '" title="Minimise">–</button><button type="button" class="bx-minbar">' + esc(label) + '</button>' + html + '</div>';
    // ---- customise: show, hide, move and resize sections; pin drivers; text size; keys (saved per browser) ----
    setTimeout(() => { const secs = document.getElementById('bxSecs'), box = document.getElementById('bxCustomBox'), page = document.getElementById('bxPage'); if (!secs || !box) return;
      const KEY = 'pfrl.boothLayout'; let L = {}; try { L = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { }
      // saved on this device and with the commentator's account, so each one has his own Booth on any device (Mark, 14 Dec 2026)
      let sendT, dirty = false; const save = () => { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { } if (ONE_SITE) { clearTimeout(sendT); sendT = setTimeout(() => fetch('/api/booth-layout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(L) }).catch(() => { }), 600); } };
      if (ONE_SITE) fetch('/api/booth-layout').then(r => r.ok ? r.json() : null).then(j => { if (dirty) return; if (j && Object.keys(j).length) { L = j; try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { } apply(); } else if (Object.keys(L).length) save(); }).catch(() => { });
      const all = () => [...secs.children];
      const apply = () => { const order = L.order || all().map(x => x.dataset.sec);
        all().forEach(x => { const k = x.dataset.sec, i = order.indexOf(k); x.style.order = i < 0 ? 99 : i; x.classList.toggle('wide', (L.wide || {})[k] ?? x.classList.contains('wide')); });
        // until a commentator chooses, the parts that matter open by themselves: the title fight (when it's live), fights, talking points and battle (Mark, 14 Dec 2026: "we don't want him to have to open too many boxes")
        const KEYS = all().map(x => x.dataset.sec), DEF = KEYS; // to start, every part is on but minimised to a bar: tap + to show it (Mark, 14 Dec 2026: "make it like this as standard")
        all().forEach(x => { const cs = [...x.querySelectorAll('.hub-card')]; if (cs.length > 1) cs.forEach((c, i) => { c.classList.add('bx-multi'); const mn = (L.cmin || []).includes(x.dataset.sec + ':' + i); c.classList.toggle('cmin', mn); const hd = c.querySelector('.hub-card-head'); let b = hd?.querySelector('.bx-cmin'); if (hd && !b) { b = document.createElement('button'); b.type = 'button'; b.className = 'bx-cmin'; hd.querySelector('h2')?.after(b); } if (b) { b.textContent = mn ? '+' : '–'; b.setAttribute('aria-label', (mn ? 'Show ' : 'Minimise ') + (hd.querySelector('h2')?.textContent || '')); } }); });
        all().forEach(x => { x.hidden = !(L.open || DEF).includes(x.dataset.sec); const m = (L.min || KEYS).includes(x.dataset.sec); x.classList.toggle('min', m); const b = x.querySelector(':scope > .bx-min'); if (b) { b.textContent = m ? '+' : '–'; b.title = m ? 'Show' : 'Minimise'; } });
        const tk = document.getElementById('bxTicks'); if (tk) tk.innerHTML = '<b>' + ((L.open || DEF).length ? 'Open:' : 'Tap to open:') + '</b>' + [...all()].sort((a, b) => order.indexOf(a.dataset.sec) - order.indexOf(b.dataset.sec)).map(x => '<label><input type="checkbox" data-tick="' + x.dataset.sec + '"' + (x.hidden ? '' : ' checked') + '> ' + x.dataset.label + '</label>').join('');
        page.style.setProperty('--bx-scale', L.scale || 1);
        const pins = L.pins || [], dm = L.dmin || []; document.querySelectorAll('.bx-card').forEach(c => { const on = pins.includes(c.dataset.name), small = dm.includes(c.dataset.name); c.classList.toggle('pinned', on); c.classList.toggle('dmin', small); c.style.order = on ? -1 : small ? 1 : 0; const hd = c.querySelector('header'); if (hd) hd.title = small ? 'Tap to show this driver in full' : 'Tap to shrink this driver'; const st = c.querySelector('.bx-pin'); if (st) st.textContent = on ? '★' : '☆'; }); };
      const draw = () => { const order = L.order || all().map(x => x.dataset.sec);
        const rows = [...all()].sort((a, b) => order.indexOf(a.dataset.sec) - order.indexOf(b.dataset.sec));
        box.innerHTML = '<p class="muted">Move each part up or down, and make it full width or half. Tick what to show in the box above. Saved with your account, so it is the same on any device.</p>' + rows.map(x => { const k = x.dataset.sec, shown = !(L.hide || []).includes(k), wide = x.classList.contains('wide');
          return '<div class="bx-row"><label>' + x.dataset.label + '</label><button type="button" data-up="' + k + '" aria-label="Move up">▲</button><button type="button" data-down="' + k + '" aria-label="Move down">▼</button><button type="button" data-wide="' + k + '">' + (wide ? 'Full width' : 'Half width') + '</button></div>'; }).join('') +
          '<button type="button" class="hub-btn" id="bxReset">Reset to standard</button>'; };
      box.addEventListener('click', e => { const t = e.target, order = L.order || all().map(x => x.dataset.sec);
        const mv = (k, d) => { const i = order.indexOf(k), j = i + d; if (j < 0 || j >= order.length) return; [order[i], order[j]] = [order[j], order[i]]; L.order = order; };
        if (t.dataset.up) mv(t.dataset.up, -1); else if (t.dataset.down) mv(t.dataset.down, 1);
        else if (t.dataset.wide) { const x = secs.querySelector('[data-sec="' + t.dataset.wide + '"]'); L.wide = { ...(L.wide || {}), [t.dataset.wide]: !x.classList.contains('wide') }; }
        else if (t.id === 'bxReset') { L = {}; } else return;
        save(); apply(); draw(); });
      box.addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; const h = new Set(L.hide || []); e.target.checked ? h.delete(k) : h.add(k); L.hide = [...h]; save(); apply(); });
      const openSec = (k, on = true) => { const o = new Set(L.open || all().map(x => x.dataset.sec)); on ? o.add(k) : o.delete(k); L.open = [...o]; save(); apply(); };
      // tapping an open part's title bar closes it again, the same as the – button (Mark, 14 Dec 2026)
      // a part with two boxes (Title permutations): each box opens and closes on its own title bar (Mark, 14 Dec 2026: "both should have a dropdown")
      secs.addEventListener('click', e => { const hd = e.target.closest('.hub-card-head'); if (!hd || (e.target.closest('a,button,select,input') && !e.target.closest('.bx-cmin'))) return; const sc = hd.closest('.bx-sec'); if (!sc || sc.parentElement !== secs) return;
        const cards = [...sc.querySelectorAll('.hub-card')]; if (cards.length > 1) { const key = sc.dataset.sec + ':' + cards.indexOf(hd.closest('.hub-card')), m = new Set(L.cmin || []); m.has(key) ? m.delete(key) : m.add(key); L.cmin = [...m]; save(); apply(); }
        else sc.querySelector(':scope > .bx-min')?.click(); });
      secs.addEventListener('click', e => { const b = e.target.closest('.bx-min, .bx-minbar'); if (!b || b.parentElement.parentElement !== secs) return; const k = b.parentElement.dataset.sec, m = new Set(L.min || all().map(x => x.dataset.sec)); m.has(k) ? m.delete(k) : m.add(k); L.min = [...m]; save(); apply(); });
      // drag a part by its ⠿ handle to move it up or down; half-width parts sit side by side (Mark, 14 Dec 2026)
      secs.addEventListener('pointerdown', e => { const h = e.target.closest('.bx-drag'); if (!h || h.parentElement.parentElement !== secs) return; e.preventDefault();
        const me = h.parentElement, k = me.dataset.sec; me.classList.add('dragging'); try { h.setPointerCapture(e.pointerId); } catch { }
        const move = ev => { const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.bx-sec'); if (!t || t === me || t.parentElement !== secs) return;
          const r = t.getBoundingClientRect(), after = t.classList.contains('wide') || me.classList.contains('wide') ? ev.clientY > r.top + r.height / 2 : ev.clientX > r.left + r.width / 2;
          const order = (L.order || all().map(x => x.dataset.sec)).filter(x => x !== k), i = order.indexOf(t.dataset.sec); if (i < 0) return;
          order.splice(after ? i + 1 : i, 0, k); if ((L.order || []).join() === order.join()) return; L.order = order; apply(); };
        const end = () => { me.classList.remove('dragging'); h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', end); h.removeEventListener('pointercancel', end); save(); };
        h.addEventListener('pointermove', move); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end); });
      document.getElementById('bxTicks')?.addEventListener('change', e => { const k = e.target.dataset.tick; if (k) openSec(k, e.target.checked); });
      const showSec = k => { const m = new Set(L.min || all().map(x => x.dataset.sec)); m.delete(k); L.min = [...m]; openSec(k); }; // on and not minimised
      document.getElementById('bxFind')?.addEventListener('input', e => { if (e.target.value.trim()) { const x = secs.querySelector('[data-sec="drivers"]'); if (!x || x.hidden || x.classList.contains('min')) showSec('drivers'); } });
      // open or close every part at once (Mark, 14 Dec 2026)
      document.getElementById('bxOpenAll').onclick = () => { L.min = []; L.cmin = []; save(); apply(); };
      document.getElementById('bxCloseAll').onclick = () => { L.min = all().map(x => x.dataset.sec); save(); apply(); };
      document.getElementById('bxCustom').onclick = () => { box.hidden = !box.hidden; const tk = document.getElementById('bxTicks'); if (tk) tk.hidden = box.hidden; if (!box.hidden) draw(); };
      document.getElementById('bxSmaller').onclick = () => { L.scale = Math.max(.8, +((L.scale || 1) - .1).toFixed(1)); save(); apply(); };
      document.getElementById('bxBigger').onclick = () => { L.scale = Math.min(1.6, +((L.scale || 1) + .1).toFixed(1)); save(); apply(); };
      // tap the top of a driver's card to shrink him to one line, moved to the end; tap it again to bring him back (Mark, 14 Dec 2026: "click the top of card only")
      page.addEventListener('click', e => { const b = e.target.closest('.bx-card header'); if (!b || e.target.closest('.bx-pin, a, .bx-open')) return; e.stopPropagation(); const n = b.closest('.bx-card').dataset.name, m = new Set(L.dmin || []); m.has(n) ? m.delete(n) : m.add(n); L.dmin = [...m]; save(); apply(); }, true);
      page.addEventListener('click', e => { const p = e.target.closest('.bx-pin'); if (!p) return; e.stopPropagation(); const n = p.closest('.bx-card').dataset.name, pins = new Set(L.pins || []); pins.has(n) ? pins.delete(n) : pins.add(n); L.pins = [...pins]; save(); apply(); }, true);
      // keys: "/" finds; a number + Enter jumps to that car; two numbers + Enter open a battle
      const find = document.getElementById('bxFind');
      document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== find && !/input|select|textarea/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); find?.focus(); find?.select(); } });
      find?.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const nums = find.value.match(/\d{1,2}/g) || [];
        const byNo = n => facts.find(f => String(num(f.d.name)) === n)?.d.name;
        if (nums.length >= 2) { const a = byNo(nums[0]), b = byNo(nums[1]); if (a && b) { showSec('battle'); document.getElementById('btA').value = a; document.getElementById('btB').value = b; document.getElementById('btA').dispatchEvent(new Event('change')); find.value = ''; find.dispatchEvent(new Event('input')); document.getElementById('bxBattle').scrollIntoView({ behavior: 'smooth', block: 'center' }); } return; }
        const c = [...document.querySelectorAll('.bx-card')].find(c => !c.hidden); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1500); } });
      apply(); }, 0);
    // ---- battle card (Mark, 14 Dec 2026: "Watson and Ash are battling. What does the commentator need to know?") ----
    // live gaps, tyres and lapped cars come from Brad's Commentator app; this is everything the results can add
    const maxPts = Math.max(1, ...DB.results.filter(x => x.season === s).map(x => x.points || 0));
    const battle = (an, bn) => {
      const A = facts.find(f => f.d.name === an), B = facts.find(f => f.d.name === bn); if (!A || !B) return '';
      const nameOf = f => flag(f.d.name) + esc(dn(f.d.name));
      const gap = Math.abs(A.d.points - B.d.points), [hi, lo] = A.d.points >= B.d.points ? [A, B] : [B, A];
      let a = 0, b = 0; const met = [];
      for (const x of DB.results.filter(r => r.driver === an && r.season === s)) { const y = DB.results.find(r => r.driver === bn && r.season === s && r.round === x.round); if (!y) continue;
        const xp = fin(x) ? x.position : 99, yp = fin(y) ? y.position : 99; if (xp < yp) a++; else if (yp < xp) b++; met.push({ r: x.round, ev: x.event, xp: pos(x), yp: pos(y) }); }
      const allA = DB.results.filter(r => r.driver === an), allB = DB.results.filter(r => r.driver === bn); let ca = 0, cb = 0;
      for (const x of allA) { const y = allB.find(r => r.season === x.season && r.round === x.round); if (!y) continue; const xp = fin(x) ? x.position : 99, yp = fin(y) ? y.position : 99; if (xp < yp) ca++; else if (yp < xp) cb++; }
      const around = f => { const i = st.drivers.findIndex(d => d.name === f.d.name), up = st.drivers[i - 1], dn_ = st.drivers[i + 1];
        return (up ? 'P' + i + ' ' + esc(dn(up.name)) + ' (+' + (up.points - f.d.points) + ')' : 'Leader') + ' · ' + (dn_ ? 'P' + (i + 2) + ' ' + esc(dn(dn_.name)) + ' (−' + (f.d.points - dn_.points) + ')' : 'last'); };
      const col = f => '<div class="bt-side" style="--c:' + colour(f.d.team) + '"><img class="bx-helm" data-hid="' + esc(studioId(f.d.name)) + '" src="' + STUDIO + '/p/helmet/' + encodeURIComponent(studioId(f.d.name)) + '?top" alt="" onerror="this.remove()">' +
        '<b class="bt-name">' + nameOf(f) + (num(f.d.name) != null ? ' <small>#' + num(f.d.name) + '</small>' : '') + '</b><span class="muted">' + esc(f.d.team) + '</span>' +
        '<dl><div><dt>Championship</dt><dd>P' + (f.i + 1) + ' · ' + f.d.points + ' pts</dd></div><div><dt>Around them</dt><dd>' + around(f) + '</dd></div>' +
        '<div><dt>Form</dt><dd>' + (f.rs.slice(-5).reverse().map(x => pos(x)).join(' ') || '-') + '</dd></div>' +
        '<div><dt>Qualifying</dt><dd>best P' + (f.bestQ ?? '-') + ' · avg ' + (f.avgQ != null ? f.avgQ.toFixed(1) : '-') + '</dd></div>' +
        '<div><dt>At ' + esc(ev || 'this track') + '</dt><dd>' + (f.hereRs.length ? f.hereRs.map(x => 'S' + x.season + ' ' + pos(x)).join(', ') : 'not since S' + Math.min(...DB.races.map(r => r.season))) + '</dd></div>' +
        '<div><dt>Season</dt><dd>' + f.d.wins + 'W · ' + f.rs.filter(x => fin(x) && x.position <= 3).length + ' pod · ' + f.dnfs + ' DNF</dd></div>' +
        (f.h2h ? '<div><dt>Team-mate</dt><dd>' + esc(dn(f.h2h.mate)) + ' (' + f.h2h.a + '-' + f.h2h.b + ')</dd></div>' : '') +
        '<div class="bx-pp" data-pp="' + esc(f.d.name) + '"></div></dl></div>';
      const needs = !start && roundsLeft ? pairNeeds(hi.d, lo.d, roundsLeft) : '';
      const lines = [
        gap === 0 ? 'Level on points in the championship.' : nameOf(hi) + ' leads ' + nameOf(lo) + ' by ' + plural(gap, 'point') + ' in the championship' + (gap < maxPts ? ', so this race can still swap them.' : '; this race can\'t swap them.'),
        met.length ? 'This season: ' + nameOf(A) + ' ahead ' + a + ', ' + nameOf(B) + ' ahead ' + b + ' (' + plural(met.length, 'race') + ' together).' : 'They haven\'t raced each other this season.',
        (ca + cb) ? 'All-time in PFRL: ' + esc(dn(an)) + ' ahead ' + ca + ', ' + esc(dn(bn)) + ' ahead ' + cb + '.' : '',
        met.length ? 'Recent races (' + esc(dn(an)) + ' v ' + esc(dn(bn)) + '): ' + met.slice(-3).reverse().map(m => esc(m.ev) + ' ' + m.xp + ' v ' + m.yp).join(' · ') + '.' : '',
        A.d.team === B.d.team ? 'Team-mates: this is an inter-team battle for ' + esc(A.d.team) + '.' : ''].filter(Boolean);
      return '<div class="bt-head">' + lines.map(l => '<p>' + l + '</p>').join('') + needs + '</div><div class="bt-grid">' + col(A) + col(B) + '</div><p class="d2-note">Live gap, tyres, pit stops and lapped cars: Brad\'s Commentator app.</p>';
    };
    setTimeout(() => { const a = document.getElementById('btA'), b = document.getElementById('btB'), out = document.getElementById('bxBattle'); if (!a || !b || !out) return;
      const go = () => { if (a.value && b.value && a.value !== b.value) { out.innerHTML = battle(a.value, b.value); document.dispatchEvent(new Event('pfrl-booth-refresh')); } else out.innerHTML = '<p class="muted">Pick two drivers.</p>'; };
      a.onchange = b.onchange = go; document.getElementById('btSwap').onclick = () => { [a.value, b.value] = [b.value, a.value]; go(); }; }, 0); // tapping driver cards no longer picks a battle (Mark, 14 Dec 2026)
    // ---- this week's helmets (Mark, 14 Dec 2026: "this week's helmet gallery should be on the commentators board") ----
    // each driver's helmet for this race: their special for it, else their default; shown on the cards and as a strip
    setTimeout(() => { if (!ONE_SITE || !nx) return; const hbox = () => document.getElementById('bxHelmets'), hfail = m => { const b = hbox(); if (b && /Loading/.test(b.textContent)) b.innerHTML = '<p class="muted">' + m + '</p>'; };
      setTimeout(() => hfail('Helmets are taking too long to load. Refresh to try again.'), 15000); // never stuck on Loading (Mark, 14 Dec 2026)
      fetch('/api/gallery').then(r => r.ok ? r.json() : null).then(async j => { if (!j || !Array.isArray(j.cards)) return hfail('Helmets could not be loaded. Refresh to try again.');
      const at = c => c.season < nx.season || (c.season === nx.season && c.round <= nx.round), pick = new Map();
      for (const c of j.cards) if (c.kind === 'special' && c.season === nx.season && c.round === nx.round) pick.set(c.driver, c);
      for (const c of j.cards) { if (pick.has(c.driver) || c.kind === 'special') continue; const was = pick.get('d:' + c.driver); if ((at(c) || c.current) && (!was || c.current)) pick.set('d:' + c.driver, c); }
      const mine = id => pick.get(id) || pick.get('d:' + id);
      const swapHelmets = () => document.querySelectorAll('.bx-helm[data-hid]').forEach(img => { const c = mine(img.dataset.hid); if (c && img.dataset.set !== '1' && (c.links?.['3q'] || c.links?.front)) { img.dataset.set = '1'; img.src = c.links['3q'] || c.links.front; } });
      swapHelmets(); document.addEventListener('pfrl-booth-refresh', swapHelmets);
      const box = document.getElementById('bxHelmets'); if (!box) return;
      // only the drivers signed up on the Discord check-in, when there is one
      const ci = await fetch('/p/checkin').then(r => r.ok ? r.json() : null).then(x => x?.checkin).catch(() => null);
      const lines = ci ? [...(ci.teams || []).flatMap(t => t.drivers || []), ...(ci.reserves || [])] : [], flat = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const racing = f => !lines.length || lines.some(l => flat(l).startsWith(flat(dn(f.d.name))) || flat(l).startsWith(flat(f.d.name)) || (num(f.d.name) != null && new RegExp('-\\s*#?' + num(f.d.name) + '\\s*$').test(l)));
      const ids = new Set(facts.filter(racing).map(f => studioId(f.d.name))), list = [...ids].map(id => [id, mine(id)]).filter(x => x[1] && (x[1].links?.['3q'] || x[1].links?.front));
      box.innerHTML = list.length ? list.map(([id, c]) => '<figure class="bx-hw"><img src="' + esc(c.links['3q'] || c.links.front) + '" alt="" loading="lazy"><figcaption><b>' + esc(c.displayName) + '</b><small class="bx-hw-' + (c.kind === 'special' ? 'sp">Special' : c.auto ? 'ti">Team issue' : 'own">Own design') + '</small>' + (c.name && !/^official helmet$/i.test(c.name) ? '<em>' + esc(c.name) + '</em>' : '') + '</figcaption></figure>').join('') : '<p class="muted">No helmets posted yet.</p>'; }).catch(() => hfail('Helmets could not be loaded. Refresh to try again.')); }, 0);
    setTimeout(() => { if (ONE_SITE) fillStreams(); }, 0);
    // ---- driver cards: only the drivers signed up on the Discord check-in, kept live (every minute) (Mark, 14 Dec 2026) ----
    setTimeout(() => { if (!ONE_SITE || !nx) return; const page = document.getElementById('bxPage'), grid = page?.querySelector('.bx-grid'); if (!grid) return;
      const note = document.createElement('p'); note.className = 'bx-cinote'; grid.before(note);
      let showAll = false;
      const flat = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const tick = async () => { if (!document.body.contains(grid)) return clearInterval(timer);
        const ci = await fetch('/p/checkin', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(x => x?.checkin).catch(() => null);
        const lines = ci ? [...(ci.teams || []).flatMap(t => t.drivers), ...(ci.reserves || [])] : [];
        if (!lines.length) { page.classList.remove('ci-on'); note.textContent = ''; return; }
        let n = 0; grid.querySelectorAll('.bx-card').forEach(c => { const name = c.dataset.name, no = c.dataset.no;
          const inn = lines.some(l => flat(l).startsWith(flat(dn(name))) || flat(l).startsWith(flat(name)) || (no && new RegExp('-\\s*#?' + no + '\\s*$').test(l))); c.classList.toggle('ci-out', !inn); if (inn) n++; });
        const isIn = (name, no) => lines.some(l => flat(l).startsWith(flat(dn(name))) || flat(l).startsWith(flat(name)) || (no && new RegExp('-\\s*#?' + no + '\\s*$').test(l)));
        page.querySelectorAll('li.bx-fight').forEach(li => { const oa = !isIn(li.dataset.a, li.dataset.noA), ob = !isIn(li.dataset.b, li.dataset.noB); li.hidden = !showAll && oa && ob; const nt = li.querySelector('.bx-fnote'); if (nt) nt.textContent = oa && ob ? ' (neither signed up)' : '';
          const one = li.querySelector('.bx-fone'), det = li.querySelector('details'); const msg = !showAll && ob && !oa ? li.dataset.onlyA : !showAll && oa && !ob ? li.dataset.onlyB : ''; if (one) { one.innerHTML = msg; one.hidden = !msg; } if (det) det.classList.toggle('one', !!msg); });
        page.querySelectorAll('tr[data-a]').forEach(tr => { const outA = !isIn(tr.dataset.a, tr.dataset.noA), outB = !isIn(tr.dataset.b, tr.dataset.noB), t = tr.lastElementChild; if (!tr.dataset.tag) tr.dataset.tag = t.innerHTML;
          tr.classList.toggle('tm-out', outA || outB); t.innerHTML = outA && outB ? '<span class="tm-tag off">Neither signed up</span>' : outB ? '<span class="tm-tag off">' + esc(dn(tr.dataset.b)) + ' not signed up</span>' : outA ? tr.dataset.tag + ' <span class="tm-tag off">' + esc(dn(tr.dataset.a)) + ' not signed up</span>' : tr.dataset.tag; });
        page.querySelectorAll('[data-ci]').forEach(el => el.classList.toggle('ci-out', !isIn(el.dataset.ci, el.dataset.no)));
        page.querySelectorAll('option[data-ci]').forEach(o => { o.hidden = o.disabled = !showAll && !isIn(o.dataset.ci, o.dataset.no); });
        page.querySelectorAll('.bx-nm').forEach(li => { li.hidden = !showAll && ![...li.querySelectorAll('.bx-nm-d')].some(x => isIn(x.dataset.ci, x.dataset.no)); }); // no empty team boxes // Battle lists only tonight's drivers (Mark, 22 Dec 2026)
        page.classList.toggle('ci-on', !showAll);
        note.innerHTML = (showAll ? 'Showing everyone. ' : 'Showing the <b>' + n + '</b> drivers signed up on Discord (updates every minute). ') + '<button type="button" class="bx-ciall">' + (showAll ? 'Only signed up' : 'Show everyone') + '</button>'; };
      note.addEventListener('click', e => { if (e.target.closest('.bx-ciall')) { showAll = !showAll; tick(); } });
      const timer = setInterval(tick, 60000); tick();
      document.getElementById('bxFind')?.addEventListener('input', e => page.classList.toggle('finding', !!e.target.value.trim()));
    }, 0);
    // ---- finder and live mode ----
    setTimeout(() => { const box = document.getElementById('bxFind'), page = document.getElementById('bxPage'); if (!box || !page) return;
      page.addEventListener('click', e => { const o = e.target.closest('.bx-open'); if (o) location.hash = o.dataset.href; });
      box.oninput = () => { if (box.value.includes('/')) box.value = box.value.replace(/\//g, ''); const v = box.value.trim().toLowerCase(); page.querySelectorAll('.bx-card').forEach(c => { c.hidden = !!v && !(c.dataset.no === v || c.dataset.find.includes(v)); }); };
      try { localStorage.removeItem('pfrl.boothLive'); } catch { } // Live mode removed (Mark, 14 Dec 2026): A− and A+ do the same job
      }, 0);
    // every close fight in the whole standings, not just the top 12 (Mark, 14 Dec 2026: "there must be more than 3 battles"); a fight where neither
    // driver is signed up on the live check-in is hidden, and one where only one is shows who's missing (see the check-in tick)
    // one line per fight, tap to open what each needs; closest first; when one driver isn't signed up, just the answer (Mark, 14 Dec 2026: "too much now")
    const PTS = [26, 21, 17, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    const passWith = (A, B) => { const gap = A.points - B.points; let best = null; for (let k = 1; k <= 15; k++) { const b = B.points + PTS[k - 1]; if (b > A.points) { best = k; continue; }
        if (b === A.points) { const fa = A.finishes || {}, fb = { ...(B.finishes || {}) }; fb[k] = (fb[k] || 0) + 1; let c = 0; for (let q = 1; q <= 40 && !c; q++) c = (fb[q] || 0) - (fa[q] || 0); if (c > 0) best = k; } } return best; };
    const fightList = st.drivers.map((d, i, a) => i && a[i - 1].points - d.points <= 10 && (a[i - 1].points > 0 || d.points > 0) ? { A: a[i - 1], B: d, i, gap: a[i - 1].points - d.points } : null).filter(Boolean).sort((x, y) => x.gap - y.gap || x.i - y.i);
    const fights = titleFights(s, st) + fightList.map(({ A, B, i, gap }) => { const k = passWith(A, B);
      const onlyA = esc(dn(B.name)) + ' not racing: <b>' + esc(dn(A.name)) + ' keeps P' + i + '</b>.', onlyB = esc(dn(A.name)) + ' not racing: <b>' + esc(dn(B.name)) + (k ? sheText(A.name, ' passes him with P') + k + (k > 1 ? ' or higher' : '') : ' can\'t pass him') + '</b>.';
      return '<li class="bx-fight" data-a="' + esc(A.name) + '" data-b="' + esc(B.name) + '" data-no-a="' + (num(A.name) ?? '') + '" data-no-b="' + (num(B.name) ?? '') + '" data-only-a="' + esc(onlyA) + '" data-only-b="' + esc(onlyB) + '"><details><summary>' + flag(A.name) + esc(dn(A.name)) + ' vs ' + flag(B.name) + esc(dn(B.name)) + ' for P' + i + ': ' + (gap ? plural(gap, 'point') + ' apart' : 'level on points') + '<span class="bx-fnote"></span></summary>' + (roundsLeft ? pairNeeds(A, B, roundsLeft) : '') + '</details><p class="bx-fone" hidden></p></li>'; }).join('');
    // team-mate battles: the ones that can still swap at this race are highlighted, closest first (Mark, 14 Dec 2026: "highlight if important or changeable")
    const teams = [...new Set(st.drivers.map(d => d.team))].map(t => facts.filter(f => f.d.team === t && !f.d.reserve)).filter(x => x.length === 2).map(([a, b]) => { const [x, y] = a.d.points >= b.d.points ? [a, b] : [b, a];
      const gap = x.d.points - y.d.points, live = roundsLeft && gap <= 26, close = live && gap <= 10;
      const tag = !roundsLeft ? '' : gap === 0 ? '<span class="tm-tag hot">Level</span>' : close ? '<span class="tm-tag hot">' + gap + ' pts: can swap</span>' : live ? '<span class="tm-tag">' + gap + ' pts: can swap</span>' : '<span class="tm-tag off">Decided' + (roundsLeft > 1 ? ' this race' : '') + '</span>';
      return { gap, live, html: '<tr class="' + (close ? 'tm-hot' : live ? 'tm-live' : 'tm-off') + '" data-a="' + esc(x.d.name) + '" data-b="' + esc(y.d.name) + '" data-no-a="' + (num(x.d.name) ?? '') + '" data-no-b="' + (num(y.d.name) ?? '') + '"><td>' + tLink(x.d.team, s) + '</td><td>' + flag(x.d.name) + esc(dn(x.d.name)) + '</td><td class="n b">' + x.d.points + '</td><td class="n">' + (x.h2h ? x.h2h.a + '-' + x.h2h.b : '') + '</td><td class="n b">' + y.d.points + '</td><td>' + flag(y.d.name) + esc(dn(y.d.name)) + '</td><td>' + tag + '</td></tr>' }; })
      .sort((p, q) => (q.live - p.live) || p.gap - q.gap).map(r => r.html).join('');
    return '<div class="hub-page-head"><div class="hub-crumbs"><a href="#explore">More</a> · Commentators and admins</div><h1>Comms box</h1></div>' +
      '<div id="bxPage">' +
      '<section class="hub-card bx-top" style="--c:#7A3CFF"><div><span class="d2-tab p">' + (nx ? 'Next race' : 'Last race') + '</span><p class="booth-big">' + tflag(ev) + esc(ev || '') + '</p><p class="muted">' + (nx ? ukTime(nx.start) + ' · Season ' + s + (nx.round >= 90 ? ' · Pre-season ' + (nx.round - 90) : ' · Round ' + nx.round) + (nx.format ? ' · ' + esc(nx.format) : '') + (roundsLeft === 1 ? ' · Season finale' : '') : '') + '</p></div>' +
      '<div class="hub-actions"><input id="bxFind" type="search" placeholder="Find: name or car number" title="Type a car number and press Enter to jump to that driver. Two numbers (29 20) and Enter opens a battle." aria-label="Find a driver by name or car number"><button type="button" class="hub-btn" id="bxOpenAll">Open all</button><button type="button" class="hub-btn" id="bxCloseAll">Close all</button><button type="button" class="hub-btn" id="bxCustom">Customise</button><button type="button" class="hub-btn" id="bxSmaller" aria-label="Smaller text">A−</button><button type="button" class="hub-btn" id="bxBigger" aria-label="Bigger text">A+</button>' + (nx && !start && nx.round < 90 ? '<a class="hub-btn" href="#stakes/' + s + '">What\'s at stake</a>' : '') + '</div></section>' +
      // every section can be hidden, moved and resized by each commentator, saved in their browser (Mark, 14 Dec 2026:
      // "it needs to be fully customisable for them so they can do what they need on it")
      '<div class="bx-ticks" id="bxTicks" aria-label="What to show" hidden></div>' +
      '<div class="bx-custom" id="bxCustomBox" hidden></div>' +
      '<div class="bx-secs" id="bxSecs">' +
      (nx && !start ? (() => { const tc = titleCalc(s), sk = stakesPage(s, 'home'); return tc || sk ? sec('perms', 'Title permutations', 'wide', '<div class="hub-grid two bx-perms">' + sk + tc + '</div>') : ''; })() : '') +
      (start ? (() => { // the new line-ups for the first races of a season (Mark, 22 Dec 2026; at the top for race night)
        const prevT = stable(s - 1).teams.map(t => t.name), by = {}; facts.filter(f => f.d.team && !/Reserve|after the draw/.test(f.d.team)).forEach(f => (by[f.d.team] ??= []).push(f));
        const order = Object.keys(by).sort((a, b) => ((prevT.indexOf(a) + 1) || 99) - ((prevT.indexOf(b) + 1) || 99) || a.localeCompare(b)); if (!order.length) return '';
        const was = f => !f.c.starts ? 'New to PFRL' : !f.past[0] ? '' : f.past[0].season < s - 1 ? 'Back (last raced S' + f.past[0].season + ')' : normTeam(f.past[0].team) === f.d.team ? 'Stays at ' + esc(f.d.team) : 'From ' + esc(f.past[0].team);
        const row = t => '<li class="bx-nm" style="--c:' + colour(t) + '"><b class="bx-nm-t">' + esc(t) + '</b>' + by[t].map(f => { const no = num(f.d.name) ?? f.d.rosterNo; return '<span class="bx-nm-d" data-ci="' + esc(f.d.name) + '" data-no="' + (no ?? '') + '">' + (no != null ? '<span class="bx-no">' + no + '</span>' : '') + flag(f.d.name) + '<b>' + esc(dn(f.d.name)) + '</b> <small>' + was(f) + '</small><small class="bx-nm-out">Not racing tonight</small></span>'; }).join('') + '</li>';
        return sec('newmates', 'New team-mates', 'wide', card('New team-mates · Season ' + s, '<p class="tk-meta">Each team\'s pairing for Season ' + s + ', and where each driver raced last season.</p><ul class="bx-nms">' + order.map(row).join('') + '</ul>')); })() : '') +
      sec('battle', 'Battle', 'wide', card('Battle', '<div class="bt-pick"><select id="btA" aria-label="First driver"><option value="">Driver</option>' + facts.map(f => '<option value="' + esc(f.d.name) + '" data-ci="' + esc(f.d.name) + '" data-no="' + (num(f.d.name) ?? f.d.rosterNo ?? '') + '">' + esc(dn(f.d.name)) + '</option>').join('') + '</select><button type="button" class="hub-btn" id="btSwap" aria-label="Swap">⇄</button><select id="btB" aria-label="Second driver"><option value="">Driver</option>' + facts.map(f => '<option value="' + esc(f.d.name) + '" data-ci="' + esc(f.d.name) + '" data-no="' + (num(f.d.name) ?? f.d.rosterNo ?? '') + '">' + esc(dn(f.d.name)) + '</option>').join('') + '</select></div><p class="d2-note">Or type two car numbers in Find (29 20) and press Enter.</p><div id="bxBattle"><p class="muted">Pick two drivers.</p></div>')) +
      (ONE_SITE && false ? sec('stream', 'Stream', 'wide', streamCard('Stream')) : '') + /* Comms box unchanged: no stream here (Mark, 15 Dec 2026) */
      // a plain link to the official stream (Mark asked, 15 Dec 2026): no player, just the link
      (ONE_SITE && STREAM_CHANNEL ? sec('streamlink', 'Live broadcast', 'wide', '<p class="bx-slink"><a class="hub-btn primary" href="https://twitch.tv/' + STREAM_CHANNEL + '" target="_blank" rel="noopener">Open twitch.tv/' + STREAM_CHANNEL + ' ↗</a></p>') : '') +
      sec('talking', 'Talking points', '', card('Talking points', '<p class="tk-meta">Tap a driver to see everything about them.</p>' + tpHtml())) +
      (start && !fights ? '' : sec('fights', 'Fights to watch', '', card('Fights to watch', fights ? '<ul class="booth-list">' + fights + '</ul>' : '<p class="muted">No close fights.</p>'))) +
      sec('track', 'At this track', '', card('At ' + esc(ev || 'this track'), trackHtml())) +
      // every driver streaming right now, as little live pictures; tap one to watch it here (Mark, 15 Dec 2026: "run like 20 little twitch streams")
      (ONE_SITE ? (setTimeout(boothLive, 0), sec('dlive', 'Driver streams live', 'wide', card('Driver streams live', '<div class="bx-onair-bar"><span>On air: <b id="bxOnAir">checking…</b></span><button type="button" class="bx-sl" id="bxOffAir">Take off air</button><button type="button" class="bx-sl" id="bxObsLink">Copy OBS link</button></div><div id="bxLiveWatch" class="bx-livewatch"></div><div id="bxLive" class="bx-live"><p class="muted">Checking who\'s live…</p></div>'))) : '') +
      (ONE_SITE ? sec('bans', 'Bans to serve', '', card('Bans to serve', '<ul class="booth-list" id="bxBans"><li class="muted">Loading…</li></ul>')) : '') +
      (ONE_SITE && nx ? sec('helmets', 'This week\'s helmets', 'wide', card('This week\'s helmets', '<div class="bx-hws" id="bxHelmets"><p class="muted">Loading…</p></div><p class="d2-note">What each driver wears at ' + esc(ev || 'this race') + '. Specials are one-off designs for this race. <a href="/gallery">Helmet gallery</a></p>')) : '') +
      sec('drivers', 'Standings and drivers', 'wide', card(start ? 'Every driver · Season ' + s + ' line-up' : 'Every driver · Season ' + s + ' order', '<div class="bx-grid">' + facts.map(cardOf).join('') + '</div><p class="d2-note">Form is newest first. "vs" is races finished ahead of the team-mate when both raced. Penalty points are active points this season. Tap ☆ to pin a driver to the top.</p>')) +
      (teams ? sec('mates', 'Team-mate battles', 'wide', card('Team-mate battles', '<div class="hub-table-wrap"><table class="hub-table"><thead><tr><th>Team</th><th>Ahead</th><th>Pts</th><th>Races</th><th>Pts</th><th>Behind</th><th>This race</th></tr></thead><tbody>' + teams + '</tbody></table></div>')) : '') +
      '</div>' +
      '</div>';
  }
  // Site information pages (Mark, 10 Dec: "do we need disclaimers… create all of that"): plain English, checked
  // against what the site actually stores. Contact is through PFRL staff on Discord (no email address published).
  const infoPage = (title, intro, cards) => '<div class="hub-page-head"><div class="hub-crumbs"><a href="#explore">More</a> · About this site</div><h1>' + title + '</h1><p class="muted">' + intro + '</p>' +
    '<div class="hub-chips d2-info-tabs">' + [['#privacy', 'Privacy'], ['#rules', 'Site rules'], ['#contact', 'Contact and removals']].map(([h, l]) => '<a href="' + h + '"' + (location.hash === h ? ' class="on"' : '') + '>' + l + '</a>').join('') + '</div></div>' +
    cards.map(([h, body]) => card(h, '<div class="d2-info">' + body + '</div>')).join('');
  function privacyPage() {
    return infoPage('Privacy', 'What this site keeps about you, why, and how to have it removed. Last updated 21 December 2026.', [
      ['Who runs this site', '<p>The PFRL website (pfrl.co.uk) is run by the staff of PFRL (Pure F1 Racing League), an independent online racing league. If you have a question about your information, see <a href="#contact">Contact and removals</a>.</p>'],
      ['If you just read the site', '<p>You can read the stats, races, standings and driver pages without signing in. We don\'t use advertising, tracking or analytics cookies, and we don\'t sell or share anything about visitors.</p><p>If you choose your driver or use the team draw, your choice is saved <b>in your own browser only</b>, so the site remembers it next time. Clearing your browser data removes it.</p>'],
      ['If you sign in with Discord', '<p>Signing in is for PFRL members (helmets, your season, staff tools). When you sign in, Discord tells us your <b>Discord user ID</b>, your <b>name on the PFRL server</b> and your <b>roles on the server</b>. We use these to check you\'re a member, to show the right name and to give staff and commentators their pages. We never see your Discord password or email address.</p><p>A sign-in cookie keeps you signed in for up to 7 days. It is needed for sign-in to work, so there is no cookie banner. Signing out removes it.</p>'],
      ['What members\' accounts keep', '<ul><li>The helmets you design and post, and any artwork you upload for them.</li><li>Your signature, if you add one.</li><li>Likes and votes on helmets.</li><li>Your race lobby messages, with your Discord and driver name, kept with that race night. Admins can delete messages.</li><li>The stream and social links you choose to add, shown on your driver page.</li><li>Interview answers you write on the website, word for word, with the time you saved and sent them. Only you and admins see them; they may be quoted in PFRL Paddock articles.</li><li>Community posts made before the Community page closed (16 December 2026): rig photos, hot lap screenshots and clip or video links, with your Discord name. They are no longer shown anywhere on the site and are kept privately, seen only by admins, until we decide whether to delete them. Ask us and we will delete yours.</li><li>Incident reports, your side of an incident and appeals, seen by the stewards and the drivers involved.</li><li>Name change requests you make.</li><li>Feedback you send with the "PFRL feedback" button (ideas, improvements, problems and praise), with your Discord and driver name and the page you were on. Only admins read them.</li><li>Your season entry, set by staff: race number, country flag, team and role (driver, reserve or commentator).</li></ul>'],
      ['Race results and stats', '<p>Results, standings and records come from PFRL races and show each driver\'s league name, team, country flag and results. They are part of the league\'s public record.</p>'],
      ['Race check-ins', '<p>When you sign up for a race in Discord, the check-in bot shows your server name in the check-in post. The website may show how many drivers have signed up and their server names for the next race. Names are kept for up to a day for this; Discord user IDs are never shown on the site.</p>'],
      ['Who else is involved', '<ul><li><b>Discord</b> runs the sign-in.</li><li><b>Cloudflare</b> hosts the site and stores members\' helmets and season entries.</li><li>Race videos, and their preview pictures, come from <b>YouTube</b> (played in its privacy-enhanced mode). YouTube has its own privacy policy.</li></ul><p>Everything else, including fonts, flags and logos, is served by this site itself.</p>'],
      ['Your choices', '<p>You can ask to see what we keep about you, to correct it, or to delete your helmets, signature and account information. Race results stay, because they are the league\'s record, but you can ask for a different name to be shown. See <a href="#contact">Contact and removals</a>.</p><p>If you live in the UK and are unhappy with how we handle your information, you can complain to the Information Commissioner\'s Office (ico.org.uk).</p>']
    ]);
  }
  function rulesPage() {
    return infoPage('Site rules', 'The rules for using the PFRL website (pfrl.co.uk). Last updated 21 December 2026.', [
      ['Not official Formula 1', '<p>PFRL is an independent fan league. It is not connected with, or endorsed by, Formula 1, the FIA, any Formula 1 team, EA Sports or Codemasters. Team names, logos and other trademarks belong to their owners and are shown only to identify the teams our drivers race for in the game.</p>'],
      ['Results', '<p>Results marked provisional can still change after the stewards have looked at the race. We check the figures carefully, but if something is wrong, tell us and we\'ll put it right.</p>'],
      ['Helmets, photos and videos', '<p>Only post things you made or have permission to use. Nothing offensive, nothing that breaks Discord\'s rules or PFRL\'s server rules, and nothing about anyone outside the league. Staff can remove anything, at any time, without notice.</p><p>By posting, you let PFRL show your work on the site, in Discord and on PFRL graphics and social media. You still own it, and you can ask for it to be taken down.</p>'],
      ['Staff pages', '<p>Admin and commentator pages are for the people PFRL gives those roles to. Please don\'t try to get into pages that aren\'t for you.</p>'],
      ['The site itself', '<p>The site is run by volunteers and is provided as it is: it may change, or be unavailable at times. Site content, design and graphics are © PFRL unless marked otherwise. These rules may be updated; the date at the top shows when.</p>'],
      ['Credits', '<p>Built by <b>PFRL Watson</b> and <b>PFRL-Lobster</b>. Race photos are credited on each photo.</p>']
    ]);
  }
  function contactPage() {
    return infoPage('Contact and removals', 'How to reach PFRL, correct something, or have something taken down.', [
      ['Get in touch', '<p>Message PFRL staff on the PFRL Discord server, for example <b>PFRL Watson</b>. Tell us what it\'s about and, if it\'s about something on the site, which page.</p>'],
      ['Ask for something to be removed or corrected', '<ul><li>A photo or video of you, or one you own.</li><li>Your helmets, signature or account information.</li><li>How your name is shown.</li><li>A mistake in a result or a stat.</li></ul><p>We\'ll take it down, or tell you why not, as soon as we can, usually within a few days.</p>'],
      ['Trademarks and copyright', '<p>If you own a trademark, logo or image shown here and want it removed, message PFRL staff on Discord and we\'ll remove it.</p>']
    ]);
  }

  // Join PFRL (Mark, 10 Dec: visitors need a "Join PFRL" link to the Discord sign-up form). JOIN_URL is set once Mark
  // sends the link; until then the button says the link is coming. Only facts the site already holds are stated.
  const JOIN_URL = 'https://dyno.gg/form/7810f6b'; // Mark, 10 Dec: the Dyno sign-up form (asks people to log in with Discord first)
  const DISCORD_INVITE = 'https://discord.gg/CA24Nj65n8'; // Mark, 14 Dec 2026: the PFRL server, never expires
  const discordBtn = (cls = '') => '<a class="hub-btn ' + cls + '" href="' + DISCORD_INVITE + '" target="_blank" rel="noopener">Join the Discord ↗</a>';
  const joinBtn = (cls = 'primary') => JOIN_URL ? '<a class="hub-btn ' + cls + ' d2-join" href="' + JOIN_URL + '" target="_blank" rel="noopener">Join PFRL ↗</a>' : '<span class="hub-btn d2-join off">Join link coming soon</span>';
  function joinPage() {
    const seats = typeof currentSeats !== 'undefined' ? currentSeats : 22, teams = Math.round(seats / 2);
    return '<div class="hub-page-head"><div class="hub-crumbs"><a href="#explore">More</a> · About PFRL</div><h1>Join PFRL</h1><p class="muted">Pure F1 Racing League. Race fair, race clean, be respectful.</p><div class="hub-actions">' + joinBtn() + discordBtn() + '</div></div>' +
      card('What PFRL is', '<div class="d2-info"><p>PFRL is an independent online Formula 1 racing league. Every race result, standing and record is on this site, open to anyone.</p></div>') +
      card('How a season works', '<div class="d2-info"><ul><li><b>' + teams + ' teams, ' + seats + ' race seats:</b> two drivers per team, decided by the team draw before the season.</li><li><b>Race nights:</b> Tuesday evenings, 50% races with equal performance, lights out at 20:15 UK time. See the <a href="#league/raceday">League guide</a>.</li><li><b>Reserves</b> step into a free seat when a full-time driver can\'t race.</li><li><b>Commentators</b> call the races.</li><li>Every driver gets their own page, stats, helmet designs and a race card to share.</li></ul></div>') +
      card('How to join', '<div class="d2-info"><ol><li>Press <b>Join PFRL</b>, log in with Discord when the form asks, and fill it in. You can sign up for a full-time seat (if one is free) or as a reserve.</li><li><a href="' + DISCORD_INVITE + '" target="_blank" rel="noopener">Join the PFRL Discord server</a> and message in Welcome Chat to arrange your <b>trial</b>.</li><li><b>The trial:</b> three 5-lap races, on two random tracks and one of your choice, so we can see your race pace and driving etiquette, then a 5-minute chat.</li><li>Read the <a href="#league">racing rules</a> before your first race.</li><li>Once you\'re in, sign in on this site with Discord to see your own season and design your helmet.</li></ol><p>' + joinBtn() + ' ' + discordBtn() + '</p></div>') +
      card('Watch and follow', '<div class="d2-info"><p>Results, previews and reviews of every race are on the <a href="#races">Calendar</a>. The current table is on <a href="#standings">Standings</a>.</p></div>');
  }

  // ---------- League guide (Mark, 13 Dec 2026: the Discord rules, race day times, lobby settings, penalty system and staff,
  // written down as the league posts them; see DISCORD-REFERENCE.md) ----------
  const DATA = (ONE_SITE ? '' : STUDIO) + '/data/';
  const LEAGUE_TABS = [['rules', 'Racing rules'], ['raceday', 'Race day'], ['lobby', 'Lobby settings'], ['penalties', 'Penalty points'], ['staff', 'Staff']];
  const kv = rows => '<div class="hub-tablewrap"><table class="hub-table d2-kv" data-mobile-audited="true"><tbody>' + rows.map(([k, v]) => '<tr><td>' + esc(k) + '</td><td class="b">' + esc(v) + '</td></tr>').join('') + '</tbody></table></div>';
  function leaguePage(tab) {
    tab = LEAGUE_TABS.some(t => t[0] === tab) ? tab : 'rules';
    const head = '<div class="hub-page-head"><div class="hub-crumbs"><a href="#explore">More</a> · About PFRL</div><h1>League guide</h1>' + chips(LEAGUE_TABS.map(([k, l]) => ['#league/' + k, l]), LEAGUE_TABS.find(t => t[0] === tab)[1]) + '</div>';
    const info = (t, body) => card(t, '<div class="d2-info">' + body + '</div>');
    if (tab === 'rules') return head +
      info('Assists', '<p><b>You can race with assists or without them.</b> The lobby settings show which assists are allowed.</p>') +
      info('On race night', '<ul><li>Be in <b>Tue Race Day VC</b> 15 minutes before the event.</li><li>In league races, pick your <b>assigned team and race number</b>.</li><li>Check in on Discord before every race, even if you can\'t make it: just press decline.</li><li>Don\'t ready up in the lobby or for the race until the race organiser says go.</li><li>Mics on in league lobbies. Keep chatter to a minimum while racing, and use push to talk if there is a lot of noise behind you.</li><li>Voice chat in qualifying is a must; in the race it isn\'t.</li></ul>') +
      info('On track', '<ul><li><b>No retiring on track.</b></li><li>No ramming on purpose.</li><li>Respect each other\'s space when going for an overtake.</li><li>Leave room for anyone on a flying lap if you aren\'t on one.</li><li>You can\'t win the race on lap 1, turn 1. Keep it clean and calm, and be nice to new drivers.</li></ul>') +
      info('Incidents', '<ul><li>Crashes happen, and no hard feelings: it\'s part of racing.</li><li>Record your races (Twitch or any capture) and keep your highlights or the full race. <b>The stewards can only go off the footage they have.</b></li><li>Report an incident on the <a href="' + STUDIO + '/incidents">Incidents page</a> or with a ticket in Create-A-Report on Discord. Your POV is required.</li><li>No arguing in general chat after the race: report it, or talk to the driver privately.</li><li>Penalties follow the <a href="#league/penalties">PFRL Penalty Points System</a>. Appeals: Thursday 22:00 to Friday 22:00 after the race.</li></ul>') +
      info('Respect', '<ul><li>No racism or abuse. Banter is fine.</li><li>If you have a problem, talk to an admin. Don\'t hesitate: we\'re all here to have fun and race.</li><li>Problems in direct messages between members: report them to Discord\'s Trust and Safety and block the user.</li></ul>');
    if (tab === 'raceday') return head +
      info('Race night', '<ul><li><b>Tuesdays</b>, UK time.</li><li><b>50% race, equal performance</b>, short qualifying.</li><li>Check in on Discord before the race. <b>Check-in closes 4 hours before the race.</b></li></ul>') +
      card('Times (UK)', kv([['Qualifying and race lobby up', '20:00'], ['Lights out', '20:15 (prompt)']]) + '<p class="d2-note">Be in Tue Race Day VC 15 minutes before. Practice sessions are arranged on Discord as and when.</p>') +
      card('Points', kv([[1, 26], [2, 21], [3, 17], [4, 14], [5, 12], [6, 10], [7, 9], [8, 8], [9, 7], [10, 6], [11, 5], [12, 4], [13, 3], [14, 2], [15, 1]].map(([p, n]) => ['P' + p, n + ' pts'])) + '<p class="d2-note">No point for fastest lap. Reserves score for themselves in the drivers\' championship, not for the team. Ties: most wins, then most second places, and so on.</p>') +
      info('After the race', '<ul><li>Results show straight after the race as <b>provisional</b>; they become final once the stewards sign the race off.</li><li>Incident reports on the <a href="' + STUDIO + '/incidents">Incidents page</a>, <b>Tuesday 22:00 to Wednesday 22:00</b> after the race; later reports are not accepted. Appeals: <b>Thursday 22:00 to Friday 22:00</b>; later appeals are not accepted.</li><li><b>Qualifying bans and race bans must be served at the next race you attend.</b></li><li>The race review comes out on Thursday at 20:00.</li></ul>');
    if (tab === 'lobby') return head + '<p class="muted">The settings for the Tuesday lobby, as posted in TUE-Lobby-Settings.</p>' +
      card('Lobby options', kv([['Car', 'F1 2026'], ['Car setup', 'Custom']])) +
      card('Assist restrictions', kv([['Steering assist', 'Off'], ['Braking assist', 'Off'], ['Anti-lock brakes', 'Any'], ['Traction control', 'Any'], ['Racing line', 'Any'], ['Gearbox', 'Any'], ['Pit assist', 'Off'], ['Pit release assist', 'Off'], ['ERS assist', 'Off'], ['DRS assist', 'Off'], ['Force cockpit cam', 'Off']])) +
      card('Weekend structure', kv([['Qualifying format', 'Short'], ['Session length', 'Long (50%)']])) +
      card('Weather and time of day', kv([['Weather', 'Realistic'], ['Session start', 'Realistic'], ['Forecast', 'Perfect']])) +
      card('Rules and flags', kv([['Corner cutting', 'Strict'], ['Parc fermé', 'On'], ['Pit stop', 'Immersive'], ['Safety car', 'Standard / Immersive'], ['Formation lap', 'Off'], ['Red flags', 'Off'], ['Affects licence level', 'Off']])) +
      card('Simulation settings', kv([['Equal cars', 'On'], ['Recovery mode', 'None'], ['Surface type', 'Realistic'], ['Low fuel mode', 'Hard'], ['Race starts', 'Manual'], ['Tyre temperature', 'Surface and carcass'], ['Pit lane tyre sim', 'On'], ['Unsafe pit release', 'Off'], ['Car damage', 'Standard'], ['Car damage rate', 'Standard'], ['Collisions', 'On'], ['Off for griefing', 'On']]));
    if (tab === 'penalties') { setTimeout(fillPenalties, 0); return head + '<p class="muted">The PFRL Penalty Points System. The stewards use it as a guide and can change a penalty to fit what happened.</p><div id="ppBox"><p class="muted">Loading…</p></div>'; }
    const who = (role, names) => '<div class="d2-staff"><span class="d2-tab">' + role + '</span><b>' + names.join(', ') + '</b></div>';
    return head + '<p class="muted">PFRL staff, as posted on Discord on 15 December 2026. For anything about the league, message an admin on Discord.</p>' +
      card('Staff', '<div class="d2-staffs">' + who('Owners', ['Ash #20', 'Anxst #86']) + who('Head admin', ['Watson #29']) + who('Head steward', ['Frobo #34']) + who('Stewards', ['FreshOJ #66', 'Watson #29']) + who('Appeal stewards', ['Ash #20', 'Anxst #86']) + who('Comms', ['Lobster #21']) + who('Trial runs', ['Big Wootz #46']) + '</div>') +
      info('Who does what', '<ul><li><b>Stewards</b> look at incident reports and decide penalties. A steward never decides an incident they were part of.</li><li><b>Appeal stewards</b> hear appeals, never the steward who made the decision.</li><li><b>Trial runs</b>: new drivers race a trial before joining. See <a href="#join">Join PFRL</a>.</li></ul>');
  }
  async function fillPenalties() {
    const box = document.getElementById('ppBox'); if (!box) return;
    const j = await fetch(DATA + 'ppcodes.json').then(r => r.ok ? r.json() : null).catch(() => null);
    if (!j?.codes?.length) { box.innerHTML = '<p class="muted">The penalty table could not be loaded. Try again later.</p>'; return; }
    const pen = c => [c.points ? c.points + ' pts' : '', c.seconds ? '+' + c.seconds + 's' : '', c.action || ''].filter(Boolean).join(', ') || 'Stewards decide';
    box.innerHTML = card('Offences', tbl('d2-pp', ['Code', 'Offence', 'Penalty'], j.codes.map(c => '<tr><td class="b">' + esc(c.code) + '</td><td>' + esc(c.offence) + '</td><td>' + esc(pen(c)) + '</td></tr>'))) +
      card('Limits', kv((j.thresholds || []).map(t => [t.points + ' penalty points', t.action])) + '<p class="d2-note">Qualifying bans and race bans must be served at the next race you attend. Penalty points never change championship points.</p>');
  }

  // ---------- Community (Mark, 13 Dec 2026: rig setups, hot laps, clips and race VODs, as on Discord). Members post in the
  // Driver Studio; admins approve before anything shows here. Videos are links only. ----------
  const C_KINDS = [['all', 'Everything'], ['rig', 'Rig setups'], ['hotlap', 'Hot laps'], ['clip', 'Clips'], ['vod', 'Race VODs']];
  function communityPage(kind) {
    kind = C_KINDS.some(k => k[0] === kind) ? kind : 'all';
    setTimeout(() => fillCommunity(kind), 0);
    return '<div class="hub-page-head"><div class="hub-crumbs"><a href="#explore">More</a></div><h1>Community</h1>' + chips(C_KINDS.map(([k, l]) => ['#community/' + k, l]), C_KINDS.find(k => k[0] === kind)[1]) +
      '<div class="hub-actions"><a class="hub-btn primary" href="' + STUDIO + '/community">Post yours</a></div><p class="muted">Rigs, hot laps, clips and race VODs from PFRL drivers. Every post is checked by an admin first.</p></div><div id="comBox"><p class="muted">Loading…</p></div>';
  }
  async function fillCommunity(kind) {
    const box = document.getElementById('comBox'); if (!box) return;
    const j = await fetch(DATA + 'community.json').then(r => r.ok ? r.json() : null).catch(() => null);
    if (!j) { box.innerHTML = '<p class="muted">Community posts could not be loaded. Try again later.</p>'; return; }
    const posts = j.posts.filter(p => kind === 'all' || p.kind === kind), NAME = { rig: 'Rig setup', hotlap: 'Hot lap', clip: 'Clip', vod: 'Race VOD' };
    if (!posts.length) { box.innerHTML = card('Nothing here yet', '<p class="muted">Be the first: <a href="' + STUDIO + '/community">post yours</a>.</p>'); return; }
    const when = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const item = p => '<div class="d2-post">' + (p.image ? '<img loading="lazy" alt="" src="' + (ONE_SITE ? '' : STUDIO) + '/cimg/' + p.id + '">' : '') + '<span class="d2-tab' + (p.kind === 'hotlap' ? ' p' : '') + '">' + NAME[p.kind] + '</span><b>' + esc(p.title) + '</b>' +
      (p.kind === 'hotlap' ? '<span class="d2-post-lap">' + esc(p.track) + ' <b>' + esc(p.time) + '</b></span>' : '') +
      (p.url ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener nofollow">Watch ↗</a>' : '') +
      '<small>' + esc(p.by) + (p.season ? ' · Season ' + p.season + (p.round != null ? ' round ' + p.round : '') : '') + ' · ' + when(p.at) + '</small></div>';
    const laps = posts.filter(p => p.kind === 'hotlap'), sec = t => { const m = /^(?:(\d+):)?(\d+\.\d+)$/.exec(t || ''); return m ? (+m[1] || 0) * 60 + +m[2] : 1e9; };
    const lapTable = laps.length && kind === 'hotlap' ? card('Fastest by track', tbl('d2-laps', ['Track', 'Driver', 'Time'], [...new Set(laps.map(p => p.track.toLowerCase()))].map(t => laps.filter(p => p.track.toLowerCase() === t).sort((a, b) => sec(a.time) - sec(b.time))[0]).sort((a, b) => a.track.localeCompare(b.track))
      .map(p => '<tr><td>' + esc(p.track) + '</td><td>' + esc(p.by) + '</td><td class="n b">' + esc(p.time) + '</td></tr>'))) : '';
    box.innerHTML = lapTable + '<div class="d2-posts">' + posts.map(item).join('') + '</div>';
  }

  // ---------- The league's all-time sheet (Mark, 13 Dec 2026): every PFRL driver ever, from before Season 10, as the league
  // keeps it. Shown as given; the site's own records only go back to Season 10, so the two are never mixed. ----------
  async function fillSheet() {
    const box = document.getElementById('sheetBox'); if (!box) return;
    const j = await fetch(DATA + 'alltime.json').then(r => r.ok ? r.json() : null).catch(() => null);
    if (!j?.rows?.length) { box.innerHTML = card('Coming soon', '<p class="muted">The league\'s all-time sheet will be here once an admin adds it.</p>'); return; }
    const L = [['races', 'Races'], ['wins', 'Wins'], ['second', '2nd'], ['third', '3rd'], ['fastest', 'Fastest laps'], ['poles', 'Poles'], ['titles', 'Titles'], ['constructors', 'Team titles']].filter(([k]) => j.columns.includes(k));
    const cur = j.columns.includes('current'), rows = j.rows; /* the sheet's own order, as given */
    box.innerHTML = card('Every PFRL driver', tbl('d2-sheet', ['#', 'Driver', ...L.map(x => x[1])], rows.map((r, i) => '<tr' + (cur && !r.current ? ' class="d2-past"' : '') + '><td class="pos">' + (i + 1) + '</td><td>' + (cur && r.current ? '<b>' + esc(r.driver) + '</b>' : esc(r.driver)) + '</td>' + L.map(([k]) => '<td class="n">' + (r[k] || (k === 'races' ? 0 : '')) + '</td>').join('') + '</tr>')) +
      '<p class="d2-note">The league\'s own sheet, from before Season 10, as kept by PFRL staff' + (j.asOf ? ' (up to date as of ' + esc(j.asOf) + ')' : '') + '.' + (cur ? ' Current drivers in bold.' : '') + ' Career totals on the other tabs come from the Race Control, from Season 10.</p>');
  }
  // A friendly page for anything that doesn't exist (visitors follow old or mistyped links): no old-style pages
  function notFound(what) {
    const text = { driver: 'We couldn\'t find that driver.', race: 'We couldn\'t find that race.', team: 'We couldn\'t find that team.', circuit: 'We couldn\'t find that circuit.', season: 'There\'s no season with that number.' }[what] || 'That page doesn\'t exist, or it has moved.';
    return '<div class="hub-page-head"><div class="hub-crumbs">Not found</div><h1>Page not found</h1><p class="muted">' + text + ' Try one of these:</p><div class="hub-actions"><a class="hub-btn primary" href="#home">Home</a><a class="hub-btn" href="#races">Calendar</a><a class="hub-btn" href="#standings">Standings</a><a class="hub-btn" href="#drivers">Drivers</a></div></div>';
  }
  const KNOWN_ROUTES = new Set(['', 'home', 'article', 'mypaddock', 'races', 'race', 'standings', 'stakes', 'progress', 'team', 'teams', 'drivers', 'driver', 'profile', 'teammate', 'circuit', 'circuits', 'compare', 'rivalry', 'group', 'teamvs', 'records', 'overtaking', 'leaderboard', 'achievements', 'explore', 'lobby', 'links', 'practice', 'booth', 'join', 'about', 'league', 'community', 'privacy', 'rules', 'contact', 'me', 'section', 'paddock', 'rankings', 'articles']);


  // ---------- race lobbies (Mark, 11 Dec 2026): pre-race lobby and post-race cooldown room ----------
  // Which race night: the race whose cooldown is still open (up to 16 hours after the start), else the next race.
  // "Waiting for" (Mark, 14 Dec 2026): this season's regular drivers (raced in either of the last two rounds) who haven't
  // signed up or declined yet. Matched by the race number at the end of their Discord name ("FreshOJ-66"), else by name.
  function waitingFor(c) {
    if (c.closed) return '';
    const rounds = DB.results.filter(x => x.season === current).map(x => x.round), last = Math.max(...rounds);
    // before Round 1 there are no results yet, so it's the season's full-time drivers from the roster (Mark, 23 Dec 2026: "Everyone has answered?" with 5 in)
    const fromRoster = () => (typeof currentRoster !== 'undefined' ? currentRoster : []).filter(r => r.role === 'full-time').map(r => reg[r.name] ? r.name : (Object.keys(reg).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === String(r.name).toLowerCase().replace(/[^a-z0-9]/g, '')) || r.name));
    const regulars = rounds.length ? [...new Set(DB.results.filter(x => x.season === current && x.round >= last - 1).map(x => x.driver))] : fromRoster();
    const lines = [...c.teams.flatMap(t => t.drivers), ...c.reserves, ...c.commentators, ...c.declined];
    const nums = new Set(lines.map(l => (/-\s*#?(\d{1,2})\s*$/.exec(l) || [])[1]).filter(Boolean).map(Number)); // "Frobby-34" or "Frobby-#34"
    const flat = x => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
    const names = lines.map(flat);
    const waiting = regulars.filter(n => !(num(n) != null && nums.has(+num(n))) && !names.some(l => l.startsWith(flat(dn(n))))).sort((x, y) => dn(x).localeCompare(dn(y)));
    // tidy for drivers (Mark, 31 Dec 2026: "messy"): their own answer first, then the names folded away behind a count
    let me = ''; try { me = localStorage.getItem(myDriverKey) || ''; } catch { }
    const mine = me && regulars.includes(me) ? (waiting.includes(me) ? '<span class="d2-ci-me no">You haven\'t checked in yet</span>' : '<span class="d2-ci-me yes">You\'ve answered ✓</span>') : '';
    return mine + (waiting.length ? '<details class="d2-ci-wait"><summary>' + waiting.length + ' not answered yet</summary>' + waiting.map(n => '<a href="' + driverUrl(n) + '">' + esc(dn(n)) + '</a>').join(', ') + '</details>' : '<span class="d2-ci-wait">Everyone has answered</span>');
  }
  // the next race's page: who has checked in, team by team, and who hasn't answered yet (Mark, 31 Dec 2026)
  async function fillMyPre(me) {
    const el = document.getElementById('d2MbPre'); if (!el) return;
    const j = await fetch('/data/practice-results.json').then(r => r.ok ? r.json() : null).catch(() => null), sq = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const x = (j?.races || []).filter(q => q.race.season === current).sort((a, b) => b.race.round - a.race.round).map(q => ({ q, y: q.results.find(y => sq(y.driver) === sq(me) || sq(y.driver) === sq(dn(me))) })).find(z => z.y);
    if (!x) return;
    const { q, y } = x, g = fin(y) && y.grid ? y.grid - y.position : null;
    el.href = '#race/' + q.race.season + '/' + q.race.round; el.hidden = false;
    el.querySelector('small').textContent = 'Last race · ' + q.race.event + '';
    el.querySelector('b').textContent = fin(y) ? 'P' + y.position : y.status;
    el.querySelector('em').textContent = (y.grid ? 'from P' + y.grid : '') + (g ? (g > 0 ? ' ▲' + g : ' ▼' + (-g)) : '') + ' · no points';
  }
  async function fillMyCi(me) {
    const el = document.getElementById('d2MbCi'); if (!el) return;
    const set = (b, em, cls) => { el.querySelector('b').textContent = b; el.querySelector('em').textContent = em || ''; el.classList.remove('ok', 'no'); if (cls) el.classList.add(cls); };
    const c = await fetch('/p/checkin', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(x => x?.checkin).catch(() => null);
    if (!c?.counts) return set('Not open yet', 'opens race week');
    const R = typeof currentRoster !== 'undefined' ? currentRoster : [], sq = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const e = R.find(r => sq(r.name) === sq(me) || sq(r.id) === sq(me) || sq(r.name) === sq(dn(me))), myNum = e?.number ?? num(me);
    const mine = l => { const m = /-\s*#?(\d{1,2})\s*$/.exec(l); return m ? myNum != null && +m[1] === +myNum : sq(l).startsWith(sq(dn(me))); };
    const t = c.teams.find(t => t.drivers.some(mine));
    if (t || c.reserves.some(mine)) { window.pfrlIn = true; window.pfrlWkRedo?.(); }
    if (t) return set('In ✓', normTeam(t.name) + ' · ' + c.counts.racing + ' drivers in so far', 'ok');
    if (c.reserves.some(mine)) return set('In ✓', 'as a reserve', 'ok');
    if (c.declined.some(mine)) return set('Declined', c.counts.racing + ' drivers in so far');
    set(c.closed ? 'Closed' : 'Not yet', c.closed ? 'you didn\'t answer' : 'check in on Discord', 'no');
  }
  async function fillCiCircuit() {
    const box = document.getElementById('ciCircuit'); if (!box) return;
    const c = await fetch('/p/checkin', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(x => x?.checkin).catch(() => null);
    if (!c?.counts) { box.innerHTML = card('Check-in', '<p class="muted" style="margin:0">Check-in for this race isn\'t open yet. It opens in Discord on race week.</p>'); return; }
    const n = c.counts, nm = l => esc(String(l).replace(/\s*-\s*#?\d{1,2}\s*$/, '')), list = a => a.length ? a.map(nm).join(', ') : '<span class="muted">nobody yet</span>';
    const head = '<p class="d2-ci-line"><b class="d2-ci-n">' + n.racing + '</b> racing · ' + n.seatsFree + ' seat' + (n.seatsFree === 1 ? '' : 's') + ' free · ' + n.reserves + ' reserve' + (n.reserves === 1 ? '' : 's') + ' · ' + n.declined + ' declined' + (c.closed ? ' · <b>closed</b>' : ' · closes ' + new Date(c.close * 1000).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })) + '</p>';
    // the team boxes look like the line-up graphic (Mark, 31 Dec 2026): a banner in the team's livery, then number, flag and name
    const tj = await fetch('/data/seasons/' + current + '/teams.json').then(r => r.ok ? r.json() : null).catch(() => null), sq = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const liv = t => { const x = (tj?.teams || []).find(y => sq(y.name) === sq(t) || sq(y.id) === sq(t)); return x?.livery ? [x.livery.primary, x.livery.accent || x.livery.secondary, x.livery.secondary] : [colour(t), '#0b0b0d', '#0b0b0d']; };
    const R = typeof currentRoster !== 'undefined' ? currentRoster : [];
    const who = l => { const m = /-\s*#?(\d{1,2})\s*$/.exec(l), e = m ? R.find(r => +r.number === +m[1]) : R.find(r => sq(r.name) === sq(l)); return { name: e ? (dn(e.name) || e.name) : String(l).replace(/\s*-\s*#?\d{1,2}\s*$/, ''), num: e?.number ?? (m ? m[1] : ''), nat: e?.country || '' }; };
    const drow = l => { const w = who(l); return '<div class="cilu-row"><i>' + (w.num !== '' ? '#' + esc(String(w.num)) : '') + '</i>' + (w.nat ? '<img src="/assets/flags/' + esc(w.nat) + '.png" alt="">' : '') + '<b>' + esc(w.name) + '</b></div>'; };
    const lum = h => { const v = parseInt(String(h || '#888').slice(1), 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255; };
    const box3 = (name, L, rows, cls) => '<div class="cilu-box ' + (cls || '') + '" style="--l0:' + L[0] + ';--l1:' + L[1] + ';--l2:' + L[2] + ';--ink:' + (lum(L[0]) > .55 ? '#050506' : '#fff') + ';--num:' + (lum(L[0]) < .2 ? L[1] : L[0]) + '"><div class="cilu-ban' + (lum(L[0]) > .55 && !/ferrari|red ?bull/i.test(name) ? ' dark' : '') + '">' + (cls ? '' : logo(normTeam(name))) + '<span' + (name.length > 9 ? ' class="long"' : '') + '>' + esc(name) + '</span></div><div class="cilu-ds">' + rows + '</div></div>';
    const teams = '<div class="cilu-grid">' + c.teams.map(t => box3(normTeam(t.name), liv(t.name), t.drivers.map(drow).join('') + Array.from({ length: Math.max(0, (t.seats || 2) - t.drivers.length) }, () => '<div class="cilu-row cilu-free">FREE SEAT</div>').join(''))).join('') +
      (c.reserves.length ? box3('Reserves in', ['#2a2a31', '#39FF00', '#FF5F00'], c.reserves.map(drow).join(''), 'cilu-res') : '') + '</div>';
    const wait = waitingFor(c);
    box.innerHTML = card('Check-in · who\'s racing', head + teams + '<div class="d2-ci-rest"><p><b>Declined:</b> ' + list(c.declined) + '</p>' + (c.commentators?.length ? '<p><b>Commentating:</b> ' + list(c.commentators) + '</p>' : '') + '<div><b>Not answered:</b> ' + (wait ? wait.replace('<details class="d2-ci-wait">', '<details class="d2-ci-wait" open>') : '<span class="muted">check-in closed</span>') + '</div></div>');
  }
  async function fillCheckin() {
    const j = await fetch('/p/checkin').then(r => r.ok ? r.json() : null).catch(() => null), el = document.getElementById('d2Checkin'), c = j?.checkin;
    if (!el || !c?.counts) return;
    const n = c.counts;
    if (document.querySelector('.d2-wk2')) { el.textContent = c.closed ? 'Closed' : 'Required'; return; } /* the race week shows no league counts (Mark, 1 Jan 2027) */
    el.innerHTML = '<b class="d2-ci-n">' + n.racing + '</b> in · ' + n.seatsFree + ' free · ' + n.declined + ' out' + (c.closed ? ' · closed' : ' · closes ' + new Date(c.close * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })) + waitingFor(c);
  }
  let hotwCache = null;
  const hotwData = () => hotwCache ||= fetch('/p/hotw').then(r => r.ok ? r.json() : null).catch(() => null);
  // Helmet of the week on Home until the next race (Mark, 14 Dec 2026)
  async function fillHotwHome() {
    const j = await hotwData(), el = document.getElementById('d2HotwHome'), w = j?.latest;
    if (!el || !w) return;
    const race = DB.races.find(r => r.season === w.season && r.round === w.round) || upcomingRaces.find(r => r.season === w.season && r.round === w.round);
    const who = driverNames.find(n => n.toLowerCase().replace(/[^a-z0-9]/g, '') === w.driver.replace(/[^a-z0-9]/g, '')) || null;
    el.innerHTML = '<section class="hub-card d2-hotw-home"><a href="/gallery"><img src="' + esc(w.image) + '" alt="' + esc(w.name) + '\'s helmet"></a><div><span class="d2-hotw-badge">Helmet of the week</span>' +
      '<b class="d2-hotw-name">' + (who ? '<a href="' + driverUrl(who) + '">' + esc(w.name) + '</a>' : esc(w.name)) + '</b><p class="muted">' + (race ? esc(race.event) + ' · ' : '') + 'Season ' + w.season + ', Round ' + w.round + ' · ' + w.votes + ' vote' + (w.votes === 1 ? '' : 's') + '</p>' +
      '<div class="hub-actions"><a class="hub-btn" href="/gallery">See every helmet</a><a class="hub-btn" href="/studio?make=special">Make a special for the next race</a></div></div></section>';
    el.hidden = false;
  }
  async function fillHotw(id) {
    const j = await hotwData(), el = document.getElementById('d2Hotw'), w = j?.wins?.[id];
    if (!el || !w?.length) return;
    el.innerHTML = '<span class="d2-hotw-badge">Helmet of the week</span> ' + w.length + ' win' + (w.length === 1 ? '' : 's') + ': ' + w.map(x => 'S' + x.season + ' R' + x.round).join(', ');
    el.hidden = false;
  }
  const lobbyRace = () => { const now = Date.now();
    return [...upcomingRaces, ...(typeof preSeasonRaces !== 'undefined' ? preSeasonRaces : [])].sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).find(u => Date.parse(u.start) + 16 * 3600e3 > now) || null; }; // pre-season races get a lobby too (Mark, 21 Dec 2026)
  // the pre-race lobby opens at 12:00 UK on race day; helmet of the week voting opens at 17:00 (Mark, 15 Dec 2026)
  function ukNoon(iso) { const t = Date.parse(iso), p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(t)).map(x => [x.type, x.value]));
    return t - ((+p.hour - 12) * 60 + +p.minute) * 60e3; };
  const lobbyOpen = u => u && Date.now() > ukNoon(u.start) && Date.now() < Date.parse(u.start) + 16 * 3600e3;
  const ROOMS = { pre: 'Pre-race lobby', cool: 'Cooldown room', closed: 'Cooldown room (closed)' };
  let lobbyWs = null;
  // the official PFRL stream (Twitch: official_pfrl, from the Discord posts), shown in the race lobby and the Comms box (Mark, 14 Dec 2026).
  // Twitch has the lowest delay, so it is the one used; it starts muted and doesn't play until pressed
  const STREAM_CHANNEL = 'laglobster95'; // the league stream is on Brad's Twitch, twitch.tv/laglobster95 (Mark, 15 Dec 2026). official_pfrl is Mark's own POV
  const streamCard = (title = 'Official PFRL stream') => card(title, '<div class="d2-stream"><iframe src="https://player.twitch.tv/?channel=' + STREAM_CHANNEL + '&parent=' + encodeURIComponent(location.hostname) + '&muted=true&autoplay=false" title="PFRL on Twitch" allowfullscreen loading="lazy" allow="autoplay; fullscreen; picture-in-picture"></iframe></div><p class="d2-note">If it says offline, the stream hasn\'t started yet. <a href="https://www.twitch.tv/' + STREAM_CHANNEL + '" target="_blank" rel="noopener">Open on Twitch ↗</a></p>');
  // drivers' own stream links (Twitch, YouTube, Kick) for the Comms box and the race lobby (Mark, 14 Dec 2026)
  // Driver streams live (Comms box): which drivers' Twitch channels are live, checked once a minute with Twitch's own preview
  // picture (live channels have one, offline ones are redirected to a placeholder). One small picture each, refreshed every
  // minute (20 real players at once would grind the page to a halt); tap one to play it full size at the top of the box.
  function boothLive() {
    const box = document.getElementById('bxLive'); if (!box || box.dataset.on) return; box.dataset.on = '1';
    const tick = async () => { if (!document.body.contains(box)) return clearInterval(t);
      const all = await (window.pfrlLinks ??= fetch('/data/driver-links.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
      const seasonNow = Math.max(...DB.races.map(r => r.season)), names = [...new Set(DB.results.filter(x => x.season >= seasonNow - 1).map(x => x.driver))];
      const chans = names.map(n => { const tw = streamLinksOf(all, n).find(x => x[0] === 'twitch'); const ch = tw && (/twitch\.tv\/([A-Za-z0-9_]{3,25})/.exec(tw[2]) || [])[1]; return ch ? { n, ch: ch.toLowerCase() } : null; }).filter(Boolean);
      if (STREAM_CHANNEL && !chans.some(c => c.ch === STREAM_CHANNEL)) chans.unshift({ n: '', ch: STREAM_CHANNEL, official: true });
      const live = (await Promise.all(chans.map(c => fetch('https://static-cdn.jtvnw.net/previews-ttv/live_user_' + c.ch + '-80x45.jpg?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok && !r.redirected ? c : null).catch(() => null)))).filter(Boolean);
      const off = chans.filter(c => !live.includes(c)).length;
      box.innerHTML = live.length ? '<div class="bx-livegrid">' + live.map(c => '<div class="bx-livecell"><button type="button" class="bx-livetile' + (window.pfrlOnAir === c.ch ? ' onair' : '') + '" data-ch="' + esc(c.ch) + '"' + (c.n ? ' style="--c:' + colour(normTeam(teamIn(c.n) || '')) + '"' : '') + '><img src="https://static-cdn.jtvnw.net/previews-ttv/live_user_' + c.ch + '-440x248.jpg?t=' + Date.now() + '" alt="" loading="lazy"><span class="bx-livebadge">LIVE</span><b>' + (c.official ? 'Official PFRL stream' : (num(c.n) != null ? '<i>#' + num(c.n) + '</i> ' : '') + esc(dn(c.n))) + '</b></button><button type="button" class="bx-airbtn" data-air="' + esc(c.ch) + '">' + (window.pfrlOnAir === c.ch ? '● On air' : 'Put on air') + '</button></div>').join('') + '</div>' : '<p class="muted">Nobody is live on Twitch right now.</p>';
      box.insertAdjacentHTML('beforeend', '<p class="muted small">' + live.length + ' live, ' + off + ' offline, out of ' + chans.length + ' drivers with a Twitch channel. Checked every minute. Drivers add their channel in My links.</p>'); };
    // on air control (Mark, 15 Dec 2026): OBS shows pfrl.co.uk/p/broadcast, which follows the stream picked here
    const air = async () => { const j = await fetch('/p/broadcast.json', { cache: 'no-store' }).then(r => r.json()).catch(() => null); window.pfrlOnAir = j?.ch || null;
      const el = document.getElementById('bxOnAir'); if (el) el.textContent = window.pfrlOnAir || 'nothing';
      box.querySelectorAll('[data-air]').forEach(b => { const on = b.dataset.air === window.pfrlOnAir; b.textContent = on ? '● On air' : 'Put on air'; b.classList.toggle('on', on); b.previousElementSibling?.classList.toggle('onair', on); }); };
    const setAir = async ch => { const r = await fetch('/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ch }) }).catch(() => null);
      if (!r?.ok) { const el = document.getElementById('bxOnAir'); if (el) el.textContent = 'could not change it (commentators and admins only)'; return; } air(); };
    document.getElementById('bxOffAir')?.addEventListener('click', () => setAir(''));
    document.getElementById('bxObsLink')?.addEventListener('click', async e => { const u = location.origin + '/p/broadcast'; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Copied ✓'; } catch { e.target.textContent = u; } setTimeout(() => e.target.textContent = 'Copy OBS link', 3000); });
    air(); const ta = setInterval(() => { if (!document.body.contains(box)) return clearInterval(ta); air(); }, 5000);
    box.addEventListener('click', e => { const ab = e.target.closest('[data-air]'); if (ab) { setAir(ab.dataset.air === window.pfrlOnAir ? '' : ab.dataset.air); return; } });
    box.addEventListener('click', e => { const tl = e.target.closest('.bx-livetile'); if (!tl) return; const w = document.getElementById('bxLiveWatch'); if (!w) return;
      if (w.dataset.ch === tl.dataset.ch) { w.innerHTML = ''; w.dataset.ch = ''; return; } w.dataset.ch = tl.dataset.ch;
      w.innerHTML = '<div class="d2-stream"><iframe src="https://player.twitch.tv/?channel=' + encodeURIComponent(tl.dataset.ch) + '&parent=' + encodeURIComponent(location.hostname) + '&muted=true&autoplay=true" title="Twitch stream" allowfullscreen allow="autoplay; fullscreen; picture-in-picture"></iframe></div><p class="muted small">Tap the same picture again to close it.</p>'; });
    tick(); const t = setInterval(tick, 60000);
  }
  const STREAM_SITES = [['twitch', 'Twitch'], ['youtube', 'YouTube'], ['kick', 'Kick']];
  const streamLinksOf = (all, name) => { const l = all?.[name] || all?.[String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')] || all?.[studioId(name)]; if (!l) return [];
    return STREAM_SITES.filter(([k]) => l[k] && /^https:\/\/(twitch\.tv|youtube\.com|kick\.com)\//.test(l[k])).map(([k, t]) => [k, t, l[k]]); };
  const streamButtons = xs => xs.map(([k, t, u]) => '<a class="bx-sl ' + k + '" href="' + esc(u) + '" target="_blank" rel="noopener nofollow">▶ ' + t + '</a>').join('');
  // lobby: helmet of the week countdown, and the helmets of everyone signed up tonight (Mark, 15 Dec 2026: "voting opens at 5 today,
  // closes 5 tomorrow… I want to see the helmets people have used")
  // first PFRL race, or first time at this track: a small tag so people welcome them (Mark, 15 Dec 2026)
  function lobbyTag(n, u) {
    const before = DB.results.filter(x => x.driver === n && x.round >= 1 && (x.season < u.season || (x.season === u.season && x.round < u.round)));
    return !before.length ? '<em class="lb-tag new">First race</em>' : ''; // no "first time here": our records only go back to Season 10
  }
  // "Your night" (Mark, 15 Dec 2026): each signed-in driver sees where they stand and what they've done, a nudge if they
  // haven't signed up, and their race card once the result is in. Only real results.
  async function lobbyMe(u) {
    const el = document.getElementById('lbMe'); if (!el) return;
    const who = await fetch('/api/whoami').then(r => r.ok ? r.json() : null).catch(() => null), id = who?.driver;
    const n = id && (driverNames.includes(id) ? id : driverNames.find(x => studioId(x) === id)); if (!n) return;
    const t = normTeam(teamIn(n) || ''), c = colour(t), { titleLines, out } = await lobbyFacts(u, n, 'you'), named = await lobbyFacts(u, n, 'name');
    const plain = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.trim(); };
    const myLinks = await fetch('/api/my-links').then(r => r.ok ? r.json() : null).then(j => j?.links || {}).catch(() => ({}));
    const myStream = myLinks.twitch ? 'https://twitch.tv/' + myLinks.twitch : myLinks.youtube ? 'https://youtube.com/@' + myLinks.youtube : myLinks.kick ? 'https://kick.com/' + myLinks.kick : '';
    const ci = await fetch('/p/checkin', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(x => x?.checkin).catch(() => null);
    const flat = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''), lines = ci ? [...(ci.teams || []).flatMap(x => x.drivers), ...(ci.reserves || [])] : [];
    const inn = lines.some(l => flat(l).startsWith(flat(dn(n))) || flat(l).startsWith(flat(n)) || (num(n) != null && new RegExp('-\\s*#?' + num(n) + '\\s*$').test(l)));
    const nudge = lines.length && !inn && !(ci.declined || []).some(l => flat(l).startsWith(flat(dn(n)))) ? '<p class="lb-nudge">You\'re not signed up for tonight. Sign up in #TUE-Check-In on Discord before check-in closes.</p>' : '';
    const mine = DB.results.find(x => x.driver === n && x.season === u.season && x.round === u.round);
    // post a result line: "Watson: P7, up 4 places from P11" (Mark, 15 Dec 2026)
    const resultLine = mine ? dn(n) + ': ' + (mine.status === 'Finished' && mine.position >= 1 ? 'P' + mine.position + (Number.isFinite(mine.grid) && mine.grid > mine.position ? ', up ' + (mine.grid - mine.position) + ' place' + (mine.grid - mine.position === 1 ? '' : 's') + ' from P' + mine.grid : Number.isFinite(mine.grid) ? ', from P' + mine.grid + ' on the grid' : '') : (mine.status || 'Did not finish')) + ' at ' + u.event + '.' : '';
    const aimNow = (window.lbAims || {})[studioId(n)] || '';
    const aimBox = '<label class="lb-aimpick"><span>Tonight\'s aim</span><select id="lbAimSel"><option value="">Choose (optional)</option>' + Object.entries(AIM_LABEL).map(([k, l]) => '<option value="' + k + '"' + (k === aimNow ? ' selected' : '') + '>' + l + '</option>').join('') + '</select><em id="lbAimRes">' + (aimNow ? lobbyAimTag(n, aimNow, u) : '') + '</em></label>';
    const share = aimBox + '<div class="hub-actions"><button type="button" class="hub-btn lb-post-h" id="lbPostH">🪖 Post my helmet in the chat</button>' + (myStream ? '<button type="button" class="hub-btn" id="lbGoLive">📺 I\'m live</button>' : '<a class="hub-btn" href="#links">Add your stream</a>') + (mine ? '<button type="button" class="hub-btn" id="lbPostRes">Post my result</button>' : '') + (mine ? '<a class="hub-btn primary" id="lbCard" href="' + raceUrl(u) + '">Make my race card</a>' : '') + '</div>';
    el.innerHTML = '<section class="hub-card lb-me" style="--c:' + c + '"><div class="hub-card-head"><h2>Your night</h2></div><p class="lb-me-who">' + (num(n) != null ? '<b style="color:' + c + '">#' + num(n) + '</b> ' : '') + flag(n) + '<b>' + esc(dn(n)) + '</b>' + (t ? ' <small>' + esc(t) + '</small>' : '') + '</p>' + nudge +
      (titleLines.length ? '<div class="lb-me-title">' + titleLines.map((x, k) => '<p>' + x + ' <button type="button" class="lb-fpost" data-fpost="' + esc(plain(named.titleLines[k] || x)) + '">Post</button></p>').join('') + '</div>' : '') + '<ul class="lb-me-l">' + out.map((x, k) => '<li>' + x + ' <button type="button" class="lb-fpost" data-fpost="' + esc(plain(named.out[k] || x)) + '">Post</button></li>').join('') + '</ul>' + share + '</section>';
    const cb = document.getElementById('lbCard'); if (cb) cb.onclick = () => { try { localStorage.setItem(myDriverKey, n); } catch { } };
    const say2 = t => { const e2 = document.getElementById('lbErr'); if (e2) { e2.textContent = t; setTimeout(() => { if (e2.textContent === t) e2.textContent = ''; }, 4000); } };
    const send = (obj, b, done) => { if (lobbyWs?.readyState !== 1) return say2('The chat is reconnecting. Try again in a moment.'); lobbyWs.send(JSON.stringify(obj)); if (b) { const was = b.textContent; b.textContent = done || 'Posted ✓'; setTimeout(() => { b.textContent = was; }, 2500); } };
    el.querySelectorAll('[data-fpost]').forEach(b => b.onclick = () => send({ type: 'say', text: b.dataset.fpost.slice(0, 280) }, b));
    const gl = document.getElementById('lbGoLive'); if (gl) gl.onclick = () => send({ type: 'live', on: true, url: myStream, post: true }, gl, 'You\'re live ✓');
    const pr = document.getElementById('lbPostRes'); if (pr) pr.onclick = () => send({ type: 'say', text: resultLine.slice(0, 280) }, pr);
    const as = document.getElementById('lbAimSel'); if (as) as.onchange = () => send({ type: 'aim', aim: as.value });
    document.addEventListener('pfrl-aims', () => { const e3 = document.getElementById('lbAimRes'), v = (window.lbAims || {})[studioId(n)] || ''; if (e3) e3.innerHTML = v ? lobbyAimTag(n, v, u) : ''; if (as && as.value !== v) as.value = v; });
    // post tonight's helmet (special for this race, else default) straight into the chat (Mark, 15 Dec 2026)
    // post tonight's helmet card (the approved card template, as the moving GIF) into the chat (Mark, 15 Dec 2026)
    const ph = document.getElementById('lbPostH'); if (ph) ph.onclick = async () => {
      const err = document.getElementById('lbErr'), say = t => { if (err) err.textContent = t; }, label = '🪖 Post my helmet in the chat';
      if (lobbyWs?.readyState !== 1) return say('The chat is reconnecting. Try again in a moment.');
      ph.disabled = true; ph.textContent = 'Drawing your card…';
      try {
        const id = studioId(n), res = await fetch('/api/award-data?season=' + u.season + '&round=' + u.round + '&driver=' + encodeURIComponent(id));
        const data = res.headers.get('content-type')?.includes('json') ? await res.json() : { missing: [await res.text()], drivers: [] };
        const flat = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''), d = data.drivers?.find(x => x.id === id) || data.drivers?.find(x => flat(x.name) === flat(dn(n)));
        if (!d) throw Error((data.missing || []).join(' ') || 'Design your helmet in the Studio first.');
        const mod = await import('/award-card.mjs');
        const c = { season: data.season, round: data.round, race: data.race || { event: u.event, track: u.event, country: null, provisional: false, results: false }, award: { title: '', time: null }, driver: d };
        const made = await mod.makeCard(c);
        const gif = await made.gif(p => { ph.textContent = 'Making your card ' + Math.round(p * 100) + '%'; });
        ph.textContent = 'Posting…';
        const up = await fetch('/api/lobby-card?week=' + u.season + '-' + u.round, { method: 'POST', headers: { 'Content-Type': 'image/gif' }, body: gif });
        if (!up.ok) throw Error(await up.text());
        const { url } = await up.json();
        if (lobbyWs?.readyState !== 1) throw Error('The chat is reconnecting. Try again in a moment.');
        lobbyWs.send(JSON.stringify({ type: 'hcard', url })); ph.textContent = 'Posted ✓'; say('');
      } catch (e) { say('Could not make your card: ' + (e.message || e)); ph.textContent = label; }
      ph.disabled = false; setTimeout(() => { if (ph.textContent === 'Posted ✓') ph.textContent = label; }, 3000); };
  }
  // tonight's drivers: those signed up in the Discord check-in, else everyone who raced this season
  function lobbyGrid(u) {
    const flat = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const season = [...new Set(DB.results.filter(x => x.season === u.season).map(x => x.driver))];
    return fetch('/p/checkin', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(x => x?.checkin).catch(() => null).then(ci => {
      const lines = ci ? [...(ci.teams || []).flatMap(t => t.drivers), ...(ci.reserves || [])] : [];
      const isIn = n => lines.some(l => flat(l).startsWith(flat(dn(n))) || flat(l).startsWith(flat(n)) || (num(n) != null && new RegExp('-\\s*#?' + num(n) + '\\s*$').test(l)));
      const l = lines.length ? season.filter(isIn) : []; return (l.length ? l : season).sort((a, b) => dn(a).localeCompare(dn(b))); });
  }
  // Admins: pick a driver, see the interesting facts about them tonight, copy one or put it straight in the chat box
  // (Mark, 15 Dec 2026: "admin should have a button with some of the interesting ones to copy and paste, then choose drivers")
  function lobbyAdminFacts(u) {
    const el = document.getElementById('lbFacts'); if (!el) return;
    lobbyGrid(u).then(list => {
      el.innerHTML = card('Driver facts to post', '<p class="muted small">Pick a driver, then copy a line or put it in the chat box (you can change it before sending).</p><select id="lbFSel" class="lb-fsel"><option value="">Choose a driver</option>' + list.map(n => '<option value="' + esc(n) + '">' + esc(dn(n)) + '</option>').join('') + '</select><ul id="lbFList" class="lb-flist"></ul>');
      const plain = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.trim(); };
      document.getElementById('lbFSel').onchange = async e => { const n = e.target.value, ul = document.getElementById('lbFList'); if (!n) { ul.innerHTML = ''; return; } ul.innerHTML = '<li class="muted">Loading…</li>';
        const f = await lobbyFacts(u, n, 'name'), all = [...f.titleLines, ...f.out].map(plain);
        ul.innerHTML = all.length ? all.map(x => '<li><span>' + esc(x) + '</span><span class="lb-fbtns"><button type="button" class="hub-btn" data-fcopy>Copy</button><button type="button" class="hub-btn primary" data-fput>Put in chat</button></span></li>').join('') : '<li class="muted">Nothing to say about this driver yet.</li>'; };
      el.onclick = async e => { const b = e.target.closest('[data-fcopy],[data-fput]'); if (!b) return; const t = b.closest('li').querySelector('span').textContent;
        if (b.hasAttribute('data-fput')) { const i = document.getElementById('lbText'); if (i) { i.value = t.slice(0, 280); i.focus(); i.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
        try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => { b.textContent = 'Copy'; }, 1500); };
    });
  }
  // one driver's facts for tonight: 'you' for Your night, 'name' for the admin picker (lines to post in the chat) (Mark, 15 Dec 2026)
  async function lobbyFacts(u, n, voice) {
    const out = [], ord = k => k + (k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th');
    const seq = DB.results.filter(x => x.driver === n && x.round >= 1 && (x.season < u.season || (x.season === u.season && x.round < u.round))).sort((a, b) => a.season - b.season || a.round - b.round);
    const fin = x => x.status === 'Finished' && x.position >= 1;
    if (!seq.length) out.push('Your first PFRL race. Welcome to the grid!');
    const titleLines = await lobbyStakes(u, n);
    const tb = stable(u.season, u.round - 1), i = tb?.drivers?.findIndex(d => d.name === n) ?? -1;
    if (i >= 0) { const d = tb.drivers[i], up = tb.drivers[i - 1], dn_ = tb.drivers[i + 1];
      out.push(ord(i + 1) + ' in the championship on ' + d.points + ' points.');
      if (up) out.push((up.points - d.points) + ' points behind ' + esc(dn(up.name)) + ' (' + ord(i) + ').');
      if (dn_) out.push((d.points - dn_.points) + ' points ahead of ' + esc(dn(dn_.name)) + ' (' + ord(i + 2) + ').'); }
    const here = seq.filter(x => x.event === u.event && fin(x)).sort((a, b) => a.position - b.position)[0];
    if (seq.length) { if (here) out.push('Best finish at ' + esc(u.event) + ': P' + here.position); } // Mark's wording, 15 Dec 2026 (records start at Season 10)
    const last = seq[seq.length - 1]; if (last && fin(last)) out.push('Last time out: P' + last.position + ' at ' + esc(last.event) + '.');
    const run = ok => { let k = 0; for (let j = seq.length - 1; j >= 0 && ok(seq[j]); j--) k++; return k; };
    const top10 = run(x => fin(x) && x.position <= 10), pts = run(x => fin(x) && x.points > 0), fn = run(fin);
    if (top10 >= 3) out.push('Top ten in each of your last ' + top10 + ' starts.'); else if (pts >= 3) out.push('Points in each of your last ' + pts + ' starts.'); else if (fn >= 4) out.push(fn + ' finishes in a row.');
    const sr = seq.filter(x => x.season === u.season && fin(x)); if (sr.length) { const b = sr.slice().sort((a, b2) => a.position - b2.position)[0], w = sr.filter(x => x.position === 1).length, pd = sr.filter(x => x.position <= 3).length; out.push(w ? w + ' win' + (w === 1 ? '' : 's') + (pd > w ? ' and ' + pd + ' podiums' : '') + ' this season.' : 'Best this season: P' + b.position + ' at ' + esc(b.event) + '.'); }
    if (voice === 'you') return { titleLines, out };
    const nm = esc(dn(n)), sub = x => x.replace(/^Your first PFRL race\. Welcome to the grid!$/, nm + '\'s first PFRL race. Welcome to the grid!').replace(/your last/g, 'the last').replace(/^(\d+(st|nd|rd|th) in the championship)/, nm + ': $1').replace(/^(Best here|Best finish at|Last time out|Top ten|Points in each|Best this season|First time racing|Raced here before|\d+ finishes|\d+ wins?)/, nm + ': $1');
    // every line names the driver, so a line posted on its own is clear (Mark, 15 Dec 2026: "33 points behind" didn't say who)
    const named = x => x.startsWith(nm) ? x : nm + ': ' + x;
    return { titleLines: titleLines.map(x => /^<b>(Champion tonight|Can still|Leading|Still in|Champion already)/.test(x) ? nm + ': ' + x : x), out: out.map(sub).map(named) };
  }
  // What's at stake for this driver tonight (Mark, 15 Dec 2026: "doesn't tell me the main thing… could potentially win first PFRL
  // title (Constructors if x)"). Worked out from the standings before tonight; points P1 26 to P15 1, level on points settled on countback.
  async function lobbyStakes(u, n) {
    const P = [26, 21, 17, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], NS = P.length, pts = x => (x < NS ? P[x] : 0), out = [];
    const left = upcomingRaces.filter(x => x.season === u.season && x.round >= u.round && !DB.races.some(r => r.season === x.season && r.round === x.round && r.round !== u.round)).length || 1;
    const tb = stable(u.season, u.round - 1); if (!tb?.drivers?.length) return out;
    const sheet = await fetch(DATA + 'alltime.json').then(r => r.ok ? r.json() : null).catch(() => null), srow = sheet?.rows?.find(x => [n, dn(n)].map(v => String(v).toLowerCase()).includes(String(x.driver || x.name || '').toLowerCase()));
    const first = k => srow && sheet.columns?.includes(k) && Number(srow[k]) === 0 ? ' It would be your first PFRL ' + (k === 'titles' ? 'title' : 'constructors\' title') + '.' : '';
    const beats = (a, x, b, y) => { const ap = a.points + pts(x), bp = b.points + pts(y); if (ap !== bp) return ap > bp;
      for (let p = 1; p <= 30; p++) { const d = ((a.finishes[p] || 0) + (x === p - 1 ? 1 : 0)) - ((b.finishes[p] || 0) + (y === p - 1 ? 1 : 0)); if (d) return d > 0; } return false; };
    const ord = k => 'P' + (k + 1), D = tb.drivers, i = D.findIndex(d => d.name === n), me = D[i];
    // drivers' title
    if (me && !me.reserve) {
      const rivals = D.filter(d => d !== me && !d.reserve);
      if (left > 1) { const L = D[0]; if (i === 0) out.push('<b>Leading the championship</b> with ' + left + ' races left.'); else if (L.points - me.points <= 26 * left) out.push('<b>Still in the title fight:</b> ' + (L.points - me.points) + ' points behind ' + esc(dn(L.name)) + ' with ' + left + ' races left.'); }
      else if (i === 0) {
        const G = []; for (let x = 0; x <= NS; x++) if (rivals.every(r => [...Array(NS + 1).keys()].every(y => (y === x && x < NS) || beats(me, x, r, y)))) G.push(x); else break;
        const T = rivals.filter(r => r.points + 26 >= me.points);
        if (!T.length) out.push('<b>Champion already.</b>');
        else { const onlyWin = T.length === 1 && [...Array(NS + 1).keys()].filter(x => !G.includes(x)).every(x => [...Array(NS + 1).keys()].every(y => y === 0 || (y === x && x < NS) || beats(me, x, T[0], y)));
          out.push('<b>Champion tonight' + (G.length ? ' with ' + ord(G[G.length - 1]) + ' or better' : '') + '</b>' + (onlyWin ? ', or if ' + esc(dn(T[0].name)) + ' doesn\'t win' : '') + '.' + first('titles')); }
      } else if (i > 0 && D.slice(0, i).length === 1) {
        const L = D[0], Y = [...Array(NS + 1).keys()].filter(y => y !== 0 && beats(me, 0, L, y)), others = rivals.filter(r => r !== L);
        if (Y.length && others.every(r => [...Array(NS + 1).keys()].some(y => y !== 0 && beats(me, 0, r, y))))
          out.push('<b>Can still win the title tonight:</b> needs to win, with ' + esc(dn(L.name)) + ' ' + (Y[0] >= NS ? 'not scoring' : ord(Y[0]) + ' or lower') + '.' + first('titles'));
      }
    }
    // constructors' title, for a team's race driver
    const t = normTeam(me?.team || teamIn(n) || ''), Tm = tb.teams, ti = Tm.findIndex(x => x.name === t), mine = Tm[ti];
    if (mine && me && !me.reserve) {
      const MAXT = 26 + 21, tie = (a, b) => (a.wins - b.wins >= 2 ? 'a' : b.wins - a.wins >= 2 ? 'b' : '');
      if (left > 1) { const L = Tm[0]; if (ti > 0 && L.points - mine.points <= MAXT * left) out.push('<b>' + esc(t) + ' are still in the constructors\' fight:</b> ' + (L.points - mine.points) + ' behind ' + esc(L.name) + ' with ' + left + ' races left.'); }
      else if (ti === 0) { const R2 = Tm[1]; if (R2 && mine.points - R2.points <= MAXT) { const g = mine.points - R2.points, w = tie(mine, R2);
        out.push('<b>' + esc(t) + ' are constructors\' champions</b> unless ' + esc(R2.name) + ' outscore them by ' + (w === 'b' ? g : g + 1) + ' or more tonight' + (w === 'b' ? ' (a tie goes to ' + esc(R2.name) + ' on wins)' : w === '' ? ' (by exactly ' + g + ', countback decides)' : '') + '.' + first('constructors')); } }
      else if (ti === 1 && Tm[0].points - mine.points <= MAXT) { const L = Tm[0], g = L.points - mine.points, w = tie(mine, L);
        out.push('<b>' + esc(t) + ' can win the constructors\' title tonight:</b> they need to outscore ' + esc(L.name) + ' by ' + (w === 'a' ? g : g + 1) + ' or more' + (w === 'a' ? ' (a tie goes to ' + esc(t) + ' on wins)' : w === '' ? ' (by exactly ' + g + ', countback decides)' : '') + '.' + first('constructors')); }
    }
    return out;
  }
  // a helmet posted in the chat as a helmet card (Mark, 15 Dec 2026: "can this be the gif card, and say team issue or default
  // or special"): team colours, number, name, flag, team, and the helmet turning through its views
  function helmetCard(h) {
    const c = (window.lbCards || []).find(x => x.helmet === h), d = h.replace(/-\d+$/, ''), n = driverNames.find(x => studioId(x) === d) || c?.displayName || d;
    const tm = normTeam(c?.team?.name || teamIn(n) || ''), col = colour(tm), no = c?.number ?? num(n);
    const tag = !c ? '' : c.auto ? 'Team issue' : c.kind === 'special' ? 'Special · ' + esc(c.trackName || c.track || '') : 'Default helmet';
    const views = c ? ['3q', 'side', 'front'].map(v => c.links?.[v]).filter(Boolean) : ['/h/' + h + '.png'];
    return '<a class="lb-hc" href="/gallery?driver=' + encodeURIComponent(d) + '" style="--c:' + col + '" title="Open in the gallery (Card / GIF there)">' + (tag ? '<span class="lb-hc-tag">' + tag + '</span>' : '') +
      '<span class="lb-hc-spin v' + views.length + '">' + views.map(u => '<img src="' + esc(u) + '" alt="" loading="lazy">').join('') + '</span>' +
      '<span class="lb-hc-foot">' + (no != null ? '<b class="lb-hc-no">#' + no + '</b>' : '') + flag(n) + '<b>' + esc(dn(n)) + '</b></span><span class="lb-hc-team">' + logo(tm) + esc(tm) + '</span></a>';
  }
  // drivers to tag: this season's drivers, in name order
  function lobbyAtList() { const u = lobbyRace(); return [...new Set(DB.results.filter(x => x.season === (u?.season || 0)).map(x => x.driver))].sort((a, b) => dn(a).localeCompare(dn(b))).map(n => ({ v: dn(n), c: colour(normTeam(teamIn(n) || '')), k: 'driver' })); }
  // the side boxes fold: tap a box's title bar to close or open it, remembered on this device (Mark, 15 Dec 2026: "narrow this side")
  function lobbyFold() {
    const side = document.querySelector('.d2-lb-side'); if (!side || side.dataset.fold) return; side.dataset.fold = '1';
    const SHUT = ['About the lobby', 'Driver facts to post', 'Admin', 'Streaming now'];
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('pfrl.lobbyFold') || '{}'); } catch { }
    const apply = () => side.querySelectorAll('.hub-card').forEach(c => { const t = c.querySelector('.hub-card-head h2')?.textContent.trim(); if (!t || c.dataset.ft) return; c.dataset.ft = t; c.classList.add('lb-fold'); if (saved[t] ?? SHUT.includes(t)) c.classList.add('lb-min'); });
    apply(); new MutationObserver(apply).observe(side, { childList: true, subtree: true });
    // move the boxes: drag a box by its ⠿ handle (Mark, 15 Dec 2026: "and move them as you like")
    const keyOf = el => el.querySelector('.hub-card-head h2')?.textContent.trim() || '';
    const order = () => { let o = []; try { o = JSON.parse(localStorage.getItem('pfrl.lobbyOrder') || '[]'); } catch { } return o; };
    // only moves anything when the order is actually different, so it never sets itself off again (15 Dec 2026 fix: the lobby froze)
    const sortSide = () => { const o = order(); if (!o.length) return; const now = [...side.children].filter(keyOf), want = now.slice().sort((a, b) => { const ia = o.indexOf(keyOf(a)), ib = o.indexOf(keyOf(b)); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
      if (want.every((el, k) => el === now[k])) return; want.forEach(el => side.appendChild(el)); };
    const handles = () => side.querySelectorAll('.lb-fold > .hub-card-head').forEach(h => { if (!h.querySelector('.lb-drag')) h.insertAdjacentHTML('afterbegin', '<span class="lb-drag" title="Drag to move" aria-hidden="true">⠿</span>'); });
    let sorting = false, dragging = false; new MutationObserver(() => { if (sorting || dragging) return; sorting = true; handles(); sortSide(); sorting = false; }).observe(side, { childList: true, subtree: true }); handles(); sortSide();
    // drag a box by its title bar (or the ⠿): a short tap still opens or closes it; moving the pointer a little starts the drag
    let dragged = false;
    side.addEventListener('pointerdown', e => { const h = e.target.closest('.lb-fold > .hub-card-head'); if (!h || e.button > 0 || e.target.closest('a,button,select,input')) return;
      const item = [...side.children].find(c => c.contains(h)); if (!item) return; const y0 = e.clientY, x0 = e.clientX; let on = false; dragged = false;
      const move = ev => { if (!on) { if (Math.abs(ev.clientY - y0) + Math.abs(ev.clientX - x0) < 8) return; on = true; dragged = true; dragging = true; try { side.setPointerCapture(ev.pointerId); } catch { } item.classList.add('lb-dragging'); document.body.style.userSelect = 'none'; }
        ev.preventDefault(); const over = [...side.children].filter(c => c !== item && keyOf(c)).find(c => { const r = c.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
        sorting = true; over ? (over !== item.nextSibling && side.insertBefore(item, over)) : (side.lastElementChild !== item && side.appendChild(item)); sorting = false; };
      const up = () => { side.removeEventListener('pointermove', move); side.removeEventListener('pointerup', up); side.removeEventListener('pointercancel', up); try { side.releasePointerCapture(e.pointerId); } catch { } document.body.style.userSelect = '';
        if (!on) return; item.classList.remove('lb-dragging'); try { localStorage.setItem('pfrl.lobbyOrder', JSON.stringify([...side.children].map(keyOf).filter(Boolean))); } catch { } dragging = false; };
      // once a drag starts it's captured on the column itself (it never moves), so it keeps going even over the stream player;
      // a plain tap isn't captured, so it still opens or closes the box
      side.addEventListener('pointermove', move, { passive: false }); side.addEventListener('pointerup', up); side.addEventListener('pointercancel', up); });
    // the stream at the top folds too: tap its title bar (Mark, 15 Dec 2026: "should be able to click and it falls")
    document.querySelectorAll('.hub-card').forEach(c => { if (!c.querySelector(':scope > .d2-stream') || c.dataset.ft) return; const t = c.querySelector('.hub-card-head h2')?.textContent.trim() || 'Stream'; c.dataset.ft = t; c.classList.add('lb-fold'); if (saved[t]) c.classList.add('lb-min');
      c.querySelector('.hub-card-head')?.addEventListener('click', () => { c.classList.toggle('lb-min'); saved[t] = c.classList.contains('lb-min'); try { localStorage.setItem('pfrl.lobbyFold', JSON.stringify(saved)); } catch { } }); });
    side.addEventListener('click', e => { if (dragged) { dragged = false; return; } const h = e.target.closest('.lb-fold > .hub-card-head'); if (!h || e.target.closest('a,button,select')) return; const c = h.parentNode; c.classList.toggle('lb-min'); saved[c.dataset.ft] = c.classList.contains('lb-min'); try { localStorage.setItem('pfrl.lobbyFold', JSON.stringify(saved)); } catch { } });
  }
  // Tonight's aim (Mark, 15 Dec 2026): a driver picks one; once the result is saved the site shows whether it happened
  const AIM_LABEL = { win: 'Win', podium: 'Podium', top5: 'Top five', top10: 'Top ten', points: 'Points', mate: 'Beat my team-mate', finish: 'Finish the race', gain: 'Gain places' };
  function lobbyAimDone(n, aim, u) {
    const res = DB.results.filter(x => x.season === u.season && x.round === u.round), x = res.find(y => y.driver === n); if (!res.length) return null; if (!x) return false;
    const fin = x.status === 'Finished' && x.position >= 1, p = x.position;
    if (aim === 'win') return fin && p === 1; if (aim === 'podium') return fin && p <= 3; if (aim === 'top5') return fin && p <= 5; if (aim === 'top10') return fin && p <= 10;
    if (aim === 'points') return fin && x.points > 0; if (aim === 'finish') return fin; if (aim === 'gain') return fin && Number.isFinite(x.grid) && x.grid > p;
    if (aim === 'mate') { const ms = res.filter(y => y.driver !== n && y.team && y.team === x.team); return fin && ms.length > 0 && ms.every(y => !(y.status === 'Finished' && y.position >= 1) || p < y.position); }
    return null;
  }
  function lobbyAimTag(n, aim, u) { if (!AIM_LABEL[aim]) return ''; const d = lobbyAimDone(n, aim, u); return 'Aim: ' + AIM_LABEL[aim] + (d === true ? ' <b class="lb-yes">✓</b>' : d === false ? ' <b class="lb-no2">✗</b>' : ''); }
  // tap a driver's name in the lobby: a small card with their helmet, number, team, season so far and their links
  async function lobbyDriverCard(n, u) {
    if (!driverNames.includes(n)) return; document.querySelector('.lb-dcard-modal')?.remove();
    const tm = normTeam(teamIn(n) || ''), c = colour(tm), tb = stable(u.season, 99), i = tb?.drivers?.findIndex(d => d.name === n) ?? -1, d = tb?.drivers?.[i];
    const all = await (window.pfrlLinks ??= fetch('/data/driver-links.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
    const l = all?.[n] || all?.[studioId(n)] || {}, links = LINK_SITES.filter(([k]) => l[k] && /^https:\/\/(twitch\.tv|youtube\.com|kick\.com|tiktok\.com|instagram\.com|x\.com)\//.test(l[k]));
    const ord = k => k + (k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'), aim = (window.lbAims || {})[studioId(n)];
    const box = document.createElement('div'); box.className = 'd2-modal lb-dcard-modal';
    box.innerHTML = '<div class="d2-modal-box lb-dcard" role="dialog" aria-modal="true" style="--c:' + c + '"><img class="lb-dc-helm" src="' + STUDIO + '/p/helmet/' + encodeURIComponent(studioId(n)) + '" alt="" onerror="this.remove()">' +
      '<h2>' + (num(n) != null ? '<span style="color:' + c + '">#' + num(n) + '</span> ' : '') + flag(n) + esc(dn(n)) + '</h2><p class="lb-dc-team">' + logo(tm) + esc(tm || 'No team') + '</p>' +
      (d ? '<p>' + ord(i + 1) + ' in Season ' + u.season + ' on ' + d.points + ' points' + (d.wins ? ', ' + d.wins + ' win' + (d.wins === 1 ? '' : 's') : '') + '.</p>' : '') + (aim && AIM_LABEL[aim] ? '<p>' + lobbyAimTag(n, aim, u) + '</p>' : '') +
      (links.length ? '<div class="lb-dc-links">' + links.map(([k, t]) => '<a class="hub-btn d2-dl ' + k + '" href="' + esc(l[k]) + '" target="_blank" rel="noopener nofollow">' + t + '</a>').join('') + '</div>' : '<p class="muted small">No stream or social links added yet.</p>') +
      '<span class="d2-modal-btns"><a class="hub-btn" href="' + driverUrl(n) + '">Driver page</a></span><button type="button" class="d2-modal-close">Close</button></div>';
    const close = () => { box.remove(); removeEventListener('keydown', k); }, k = e => { if (e.key === 'Escape') close(); };
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.d2-modal-close') || e.target.closest('.lb-dc-links a, .d2-modal-btns a')) setTimeout(close, 0); });
    addEventListener('keydown', k); document.body.appendChild(box);
  }
  // lights-out countdown at the top of the lobby, with five start lights: red until the race starts, then green (Mark, 15 Dec 2026)
  function lobbyClock() {
    const el = document.getElementById('lbClock'); if (!el || el.dataset.on) return; el.dataset.on = '1';
    const st = +el.dataset.start;
    const left = ms => { const sec = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return (h ? h + 'h ' : '') + (h || m ? m + 'm ' : '') + String(s).padStart(2, '0') + 's'; };
    const lights = c => '<span class="lb-lights ' + c + '" aria-hidden="true">' + '<i></i>'.repeat(5) + '</span>';
    const tick = () => { if (!document.body.contains(el)) return clearInterval(t); const now = Date.now();
      el.innerHTML = now < st ? lights('red') + '<span>Lights out in</span><b>' + left(st - now) + '</b>' : now < st + 100 * 60e3 ? lights('green') + '<b class="go">Racing now</b>' : lights('off') + '<b>Cooldown</b><span>The race is over. How did it go?</span>'; };
    tick(); const t = setInterval(tick, 1000);
  }
  function lobbyHelmets(u) {
    const clock = document.getElementById('lbVoteClock'), box = document.getElementById('lbHelmets'); if (!clock || !box) return;
    const left = ms => { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); return (h ? h + 'h ' : '') + (m % 60) + 'm'; };
    const tick = () => { if (!document.body.contains(clock)) return clearInterval(t); const now = Date.now(), o = +clock.dataset.open, c = +clock.dataset.close;
      clock.innerHTML = now < o ? 'Voting opens in <b>' + left(o - now) + '</b>' : now < c ? 'Voting closes in <b>' + left(c - now) + '</b>' : 'Voting has closed'; };
    tick(); const t = setInterval(tick, 30000);
    const flat = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const grid = [...new Set(DB.results.filter(x => x.season === u.season).map(x => x.driver))];
    fetch('/p/checkin', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(x => x?.checkin).catch(() => null).then(ci => {
      const lines = ci ? [...(ci.teams || []).flatMap(t => t.drivers), ...(ci.reserves || [])] : [];
      const isIn = n => lines.some(l => flat(l).startsWith(flat(dn(n))) || flat(l).startsWith(flat(n)) || (num(n) != null && new RegExp('-\\s*#?' + num(n) + '\\s*$').test(l)));
      const who = lines.length ? grid.filter(isIn) : [];
      if (!who.length) { box.innerHTML = '<p class="muted">The helmets show here once drivers sign up for tonight.</p>'; return; }
      // the helmet each driver wears for THIS race: his special for it, else his default helmet (same rule as the gallery's vote box)
      fetch(STUDIO + '/api/gallery', { credentials: 'include' }).then(r => r.ok ? r.json() : null).catch(() => null).then(g => {
        const all = (g?.cards || []).filter(c => !c.reserveHidden), pick = new Map(), at = c => c.season < u.season || (c.season === u.season && c.round <= u.round);
        for (const c of all) if (c.kind === 'special' && c.season === u.season && c.round === u.round) pick.set(c.driver, c);
        for (const c of all) { if (pick.has(c.driver) || c.kind === 'special' || !at(c)) continue; const w = pick.get('s:' + c.driver); if (!w || w.season < c.season || (w.season === c.season && (w.round < c.round || (w.round === c.round && w.revision < c.revision)))) pick.set('s:' + c.driver, c); }
        for (const c of all) { if (pick.has(c.driver) || pick.has('s:' + c.driver) || c.kind === 'special') continue; if (c.current) pick.set('s:' + c.driver, c); }
        window.lbCards = all; document.querySelectorAll('.lb-hcard[data-h]').forEach(x => { x.innerHTML = helmetCard(x.dataset.h); });
        window.lbPicks = n => { const id = studioId(n); return pick.get(id) || pick.get('s:' + id); };
        const img = n => { const id = studioId(n), c = pick.get(id) || pick.get('s:' + id); return c ? (c.links?.['3q'] || c.links?.front) : STUDIO + '/p/helmet/' + encodeURIComponent(id); };
        // vote straight from the lobby while voting is open (Mark, 15 Dec 2026)
        const open = g?.week && g.week.season === u.season && g.week.round === u.round, card = n => { const id = studioId(n); return pick.get(id) || pick.get('s:' + id); };
        const draw = () => { box.innerHTML = who.sort((a, b) => dn(a).localeCompare(dn(b))).map(n => { const c = card(n);
          const vb = !open || !c ? '' : c.mine?.own ? '<small class="lb-vown">Your helmet</small>' : '<button type="button" class="lb-vote' + (c.mine?.vote ? ' on' : '') + '" data-h="' + esc(c.helmet) + '">' + (c.mine?.vote ? 'Your vote ✓' : 'Vote') + '</button>';
          return '<div class="lb-hm"><a href="' + STUDIO + '/gallery?driver=' + encodeURIComponent(studioId(n)) + '" title="' + esc(dn(n)) + '"><img src="' + esc(img(n)) + '" alt="" loading="lazy" onerror="this.closest(\'.lb-hm\').classList.add(\'none\');this.remove()"><span>' + esc(dn(n)) + '</span>' + lobbyTag(n, u) + '</a>' + vb + '</div>'; }).join('') + '<p class="lb-verr" id="lbVErr"></p>'; };
        draw();
        box.onclick = async e => { const b = e.target.closest('.lb-vote'); if (!b) return; const c = all.find(x => x.helmet === b.dataset.h); if (!c) return; const remove = !!c.mine?.vote;
          const r = await fetch(STUDIO + '/api/vote', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(remove ? { remove: true } : { helmet: c.helmet }) }).catch(() => null);
          if (!r || !r.ok) { const t = r ? await r.text() : 'Could not save your vote.'; draw(); const el = document.getElementById('lbVErr'); if (el) el.textContent = t; return; }
          for (const x of all) if (x.mine?.vote) x.mine.vote = false; if (!remove) { c.mine = c.mine || {}; c.mine.vote = true; } draw(); };
      });
    });
  }
  function fillStreams() { (window.pfrlLinks ??= fetch('/data/driver-links.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))).then(all => {
    document.querySelectorAll('[data-sn]').forEach(el => { const xs = streamLinksOf(all, el.dataset.sn); el.innerHTML = streamButtons(xs); el.hidden = !xs.length; });
    const box = document.getElementById('lbStreams'); if (box) { const names = (typeof stable === 'function' ? stable(current).drivers.map(d => d.name) : []);
      const rows = names.map(n => [n, streamLinksOf(all, n)]).filter(x => x[1].length);
      box.innerHTML = rows.length ? '<div class="lb-sgrid">' + rows.map(([n, xs]) => '<span class="lb-sn">' + flag(n) + '<b>' + esc(dn(n)) + '</b></span><span class="lb-sb">' + streamButtons(xs) + '</span>').join('') + '</div>' : '<p class="muted">No drivers have added a stream link yet. <a href="#links">Add yours</a></p>'; } }); }
  function lobbyPage(key) {
    const u = key ? [...upcomingRaces, ...(typeof preSeasonRaces !== 'undefined' ? preSeasonRaces : [])].find(r => r.season + '-' + r.round === key) : lobbyRace();
    if (!u) return '<div class="hub-page-head"><h1>Race lobby</h1><p class="muted">No race night coming up yet. The lobby opens at 12:00 on race day.</p></div>';
    const name = esc(articleRaceNames?.[u.season + '-' + u.round] || (u.event + ' Grand Prix'));
    const head = '<div class="hub-page-head"><div class="hub-crumbs"><a href="#races">Calendar</a></div><h1>' + tflag(u.event) + name + '</h1><p class="muted"><span class="d2-tab p" id="lbRoom">Race lobby</span> ' + shortUk(u.start) + (u.round > 90 ? ' · Pre-season ' + (u.round - 90) : ' · Round ' + u.round) + (u.format ? ' · <b>' + esc(u.format) + '</b>' : '') + '</p></div>';
    const intro = '<p class="d2-note">Talk about the race with the rest of the grid. The pre-race lobby opens at 12:00 on race day and stays open through qualifying and the race' + (u.round > 90 ? '' : ' (helmet of the week voting opens at 17:00)') + '; after the flag it becomes the cooldown room until the next morning. Keep it friendly: Race fair. Race clean. Be respectful.</p>';
    if (!ONE_SITE) return head + card('Race lobby', intro + '<p class="muted">The lobby is live on the members site, where you sign in with Discord.</p>');
    if (!lobbyOpen(u)) return head + card('Race lobby', intro + '<p class="muted">Opens at 12:00 on race day, ' + new Date(u.start).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' }) + '.</p><div class="hub-actions"><a class="hub-btn" href="#links">Add your stream and socials</a></div>');
    setTimeout(() => { lobbyConnect(u); fillStreams(); lobbyHelmets(u); lobbyMe(u); lobbyFold(); }, 0);
    return '<div class="lb-head">' + head + '<div class="lb-top"><div class="lb-clock" id="lbClock" data-start="' + Date.parse(u.start) + '"></div><div class="lb-here"><span>In the lobby</span><ul id="lbPeople" class="d2-lb-people"></ul></div></div></div>' + (ONE_SITE && STREAM_CHANNEL ? streamCard() : '') + '<div class="d2-lobby"><div class="d2-lb-chat">' + card('Chat', '<div id="lbPin" class="lb-pin" hidden></div><div id="lbMsgs" class="d2-lb-msgs" aria-live="polite"><p class="muted">Connecting…</p></div><form id="lbForm" class="d2-lb-form"><input id="lbText" maxlength="280" autocomplete="off" placeholder="Say something about the race" aria-label="Message"><button class="hub-btn primary" type="submit">Send</button></form><p id="lbErr" class="d2-lb-err" role="status"></p>') + '</div>' +
      '<div class="d2-lb-side"><div id="lbMe"></div>' + card('Driver streams', '<div id="lbStreams" class="lb-streams"><p class="muted">Loading…</p></div>') + card('Streaming now', '<div id="lbLive" class="d2-lb-live"><p class="muted">No one yet.</p></div><div class="hub-actions"><button class="hub-btn" type="button" id="lbStream">I\'m streaming</button><a class="hub-btn" href="#links">My links</a></div>') +
      '<div id="lbRes"></div>' + (u.round > 90 ? '' /* no helmet of the week in pre-season */ : card('Helmet of the week', '<p class="lb-count" id="lbVoteClock" data-open="' + (Date.parse(u.start) - 3.25 * 3600e3) + '" data-close="' + (Date.parse(u.start) + 20.75 * 3600e3) + '"></p><div id="lbHelmets" class="lb-helmets"></div><p class="muted">Voting opens at 17:00 on race day and closes at 17:00 the next day. One vote each.</p><div class="hub-actions"><a class="hub-btn primary" href="/gallery">Vote helmet of the week</a></div>')) + '<div id="lbAdmin"></div>' + card('About the lobby', intro) + '</div></div>';
  }
  function lobbyConnect(u) {
    try { lobbyWs?.close(); } catch { }
    const box = () => document.getElementById('lbMsgs'); if (!box()) return;
    // signed out: say so and offer the sign-in, instead of "Connecting…" for ever (Col, 15 Dec 2026)
    if (!u.signedIn) {
      (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)).then(m => {
        if (m) { u.signedIn = true; return lobbyConnect(u); }
        const b = box(); if (!b) return; const back = encodeURIComponent('/#lobby');
        b.innerHTML = '<div class="lb-signin"><p>Sign in with Discord to read and join the chat.</p><a class="hub-btn primary" href="/auth/login?next=' + back + '">Sign in</a></div>';
        const e = document.getElementById('lbErr'); if (e) e.textContent = '';
        document.querySelectorAll('#lbForm input, #lbForm button, .d2-lobby form input, .d2-lobby form button').forEach(x => x.disabled = true);
      });
      return;
    }
    const ws = lobbyWs = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/lobby/' + u.season + '-' + u.round);
    let me = {}, myStream = '';
    fetch('/api/my-links').then(r => r.ok ? r.json() : null).then(j => { const l = j?.links || {}; myStream = l.twitch ? 'https://twitch.tv/' + l.twitch : l.youtube ? 'https://youtube.com/@' + l.youtube : l.kick ? 'https://kick.com/' + l.kick : ''; }).catch(() => { });
    const nt = d => { const t = normTeam(teamIn(d) || ''); return t ? '<span class="d2-nt" title="' + esc(t) + '">' + logo(t) + '<i style="--c:' + colour(t) + '"></i></span>' : ''; };
    // the lobby sends the driver's Studio id (e.g. "watson"); turn it back into the driver's name so the colour, number and flag show
    const byId = d => driverNames.includes(d) ? d : driverNames.find(n => studioId(n) === d) || '';
    const who = m0 => { const m = { ...m0, driver: byId(m0.driver) }; return (m.driver ? lobbyTag(m.driver, u) + nt(m.driver) + flag(m.driver) + (num(m.driver) != null ? '<span class="lb-no" style="color:' + colour(normTeam(teamIn(m.driver) || '')) + '">#' + num(m.driver) + '</span>' : '') + '<a href="' + driverUrl(m.driver) + '" data-dcard="' + esc(m.driver) + '" style="color:#fff">' + esc(dn(m.driver)) + '</a>' + (m.aimShow && (window.lbLive || []).some(x => byId(x.driver) === m.driver) ? '<span class="lb-ondot" title="Streaming now">LIVE</span>' : '') + ((a => a ? ' <em class="lb-aim" title="Tonight\'s aim">' + lobbyAimTag(m.driver, a, u) + '</em>' : '')(m.aimShow ? (window.lbAims || {})[studioId(m.driver)] : '')) : '<b>' + esc(m.name) + '</b>'); };
    // drivers named in a message show in their team colour, e.g. "AngryGuns:" from the admin facts (Mark, 15 Dec 2026)
    // team names too, in their own colour (Mark, 15 Dec 2026: "add the colours as standard")
    const TEAMS = ['Racing Bulls', 'Aston Martin', 'Red Bull', 'Cadillac', 'Mercedes', 'Ferrari', 'Williams', 'Alpine', 'McLaren', 'Audi', 'Haas'];
    const nameList = [...new Set([...driverNames.map(x => [esc(dn(x)), x]), ...TEAMS.map(t => [t, '#team:' + t])].filter(([v]) => v.length >= 3).map(JSON.stringify))].map(JSON.parse).sort((a, b) => b[0].length - a[0].length);
    const nameRe = nameList.length ? new RegExp('(^|[^A-Za-z0-9])(' + nameList.map(([v]) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![A-Za-z0-9])', 'gi') : null; // any case: "ferrari" works too (Mark, 15 Dec 2026)
    const nameCol0 = h => nameRe ? h.replace(nameRe, (all, pre, v) => { const d = nameList.find(([x]) => x.toLowerCase() === v.toLowerCase())?.[1] || ''; return pre + '<b style="color:' + colour(d.startsWith('#team:') ? d.slice(6) : normTeam(teamIn(d) || '')) + '">' + v + '</b>'; }) : h;
    const nameCol = h => nameCol0(h).replace(/(^|[^A-Za-z0-9])@(admins?)(?![A-Za-z0-9])/gi, '$1<b class="lb-at-admin">@$2</b>');
    // tagging (Mark, 15 Dec 2026: "how can people tag a team or driver or admin"): type @ to pick a driver, a team or Admin.
    // A message that tags you (your driver, your team, or Admin if you're an admin) is highlighted, and the tab shows (1) if you're away.
    let myD = '', myT = '';
    (window.pfrlWho ??= fetch('/api/whoami').then(r => r.ok ? r.json() : null).catch(() => null)).then(w => { const id = w?.driver; myD = id ? (driverNames.includes(id) ? id : driverNames.find(x => studioId(x) === id) || '') : ''; myT = myD ? normTeam(teamIn(myD) || '') : ''; });
    const mentionsMe = m => { if (m.uid && m.uid === me.id) return false; const t = String(m.text || '').toLowerCase(); if (m.kind) return false;
      const has = v => v && new RegExp('@' + v.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9])').test(t);
      return has(myD && dn(myD)) || has(myD) || has(myT) || (me.admin && /@admins?(?![a-z0-9])/.test(t)); };
    let unread = 0; const baseTitle = document.title;
    const ping = () => { if (!document.hidden) return; unread++; document.title = '(' + unread + ') ' + baseTitle; };
    addEventListener('visibilitychange', () => { if (!document.hidden && unread) { unread = 0; document.title = baseTitle; } });
    // reactions (Mark's PFRL fire first) and pinning (Mark, 15 Dec 2026)
    const EMO = ['fire', '👍', '😂', '😮', '🏁', '👏'], emo = e => e === 'fire' ? '<img src="/assets/brand/pfrl-fire.gif" alt="fire" width="18" height="18">' : e;
    let reacts = {};
    const rbar = id => { const r = reacts[id] || {}; return '<span class="lb-rx" data-rx="' + id + '">' + EMO.filter(e => r[e]?.n).map(e => '<button type="button" class="lb-r' + (r[e].me ? ' me' : '') + '" data-react="' + id + '" data-e="' + e + '">' + emo(e) + '<b>' + r[e].n + '</b></button>').join('') +
      '<button type="button" class="lb-radd" data-pick="' + id + '" title="React">+</button></span>'; };
    const line = m => '<div class="d2-lb-m' + (mentionsMe(m) ? ' lb-mention' : '') + '" data-id="' + m.id + '"><span class="d2-lb-t">' + new Date(m.ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + '</span><span class="d2-lb-who">' + who(m) + '</span><span class="d2-lb-x">' + (m.kind === 'live' && /^https:\/\/(twitch\.tv|youtube\.com|kick\.com)\//.test(m.text) ? '<span class="lb-livecard">🔴 is streaming now <a class="hub-btn primary" href="' + esc(m.text) + '" target="_blank" rel="noopener nofollow">Watch</a></span>' : m.kind === 'hcard' && /^\/lbcard\/\d{1,2}-\d{1,2}\/[a-z0-9-]+\.gif\?t=\d+$/.test(m.text) ? 'My helmet card for tonight<a class="lb-gifcard" href="' + m.text + '" target="_blank" rel="noopener"><img src="' + m.text + '" alt="Helmet card" loading="lazy"></a>' : m.kind === 'helmet' && /^[a-z0-9-]+-\d+$/.test(m.text) ? 'My helmet for tonight<div class="lb-hcard" data-h="' + m.text + '">' + helmetCard(m.text) + '</div>' : nameCol(esc(m.text))) + rbar(m.id) + '</span>' +
      (me.admin ? '<button type="button" class="d2-lb-del" data-pin="' + m.id + '" title="Pin to the top">pin</button><button type="button" class="d2-lb-del" data-del="' + m.id + '" title="Delete">×</button>' + (m.uid !== me.id ? '<button type="button" class="d2-lb-del" data-mute="' + esc(m.uid) + '" title="Pause their messages tonight">mute</button>' : '') : '') + '</div>';
    const atEnd = () => { const b = box(); return !b || b.scrollHeight - b.scrollTop - b.clientHeight < 60; };
    const add = (html, stick) => { const b = box(); if (!b) return; b.querySelector('p.muted')?.remove(); b.insertAdjacentHTML('beforeend', html); if (stick) b.scrollTop = b.scrollHeight; };
    const setRoom = r => { const el = document.getElementById('lbRoom'); if (el) el.textContent = ROOMS[r] || 'Race lobby'; const f = document.getElementById('lbText'); if (f) { f.disabled = r === 'closed' && !me.admin; f.placeholder = r === 'closed' ? 'The cooldown room has closed' : r === 'cool' ? 'How did your race go?' : 'Say something about the race'; } };
    let lastPeople = []; const people = l => { lastPeople = l; const el = document.getElementById('lbPeople'); if (el) el.innerHTML = l.length ? l.map(p => '<li>' + who({ ...p, aimShow: 1 }) + '</li>').join('') : '<li class="muted">Just you so far.</li>'; };
    const live = l => { window.lbLive = l; const el = document.getElementById('lbLive'); if (!el) return; el.innerHTML = l.length ? l.map(p => '<a class="d2-lb-stream" href="' + esc(p.url) + '" target="_blank" rel="noopener nofollow"><i></i>' + (p.driver ? esc(dn(p.driver)) : esc(p.name)) + '<span>Watch</span></a>').join('') : '<p class="muted">No one yet.</p>';
      const b = document.getElementById('lbStream'); if (b) { const on = l.some(p => p.id === me.id); b.textContent = on ? 'Stop streaming' : 'I\'m streaming'; b.dataset.on = on ? '1' : ''; } };
    // up to three pinned messages: bar in the sender's team colour, text white, names in their colours (Mark, 15 Dec 2026)
    const pinned = list => { const el = document.getElementById('lbPin'); if (!el) return; list = list || []; el.hidden = !list.length;
      el.innerHTML = list.map(p => { const d = byId(p.driver), c = d ? colour(normTeam(teamIn(d) || '')) : ''; return '<div class="lb-pin-r"' + (c ? ' style="--pc:' + c + '"' : '') + '><span class="lb-pin-t">📌 Pinned</span><span class="d2-lb-who">' + who(p) + '</span> <span class="lb-pin-x">' + (p.kind === 'helmet' || p.kind === 'hcard' ? 'My helmet for tonight' : nameCol(esc(p.text))) + '</span>' + (me.admin ? '<button type="button" class="d2-lb-del" data-unpin="' + p.id + '">unpin</button>' : '') + '</div>'; }).join(''); };
    // admins: the current mode in orange, and what that means right now (Mark, 15 Dec 2026)
    const roomMode = (mode, rm) => { const box2 = document.getElementById('lbAdmin'); if (!box2) return; mode = mode || 'auto';
      box2.querySelectorAll('[data-room]').forEach(b => b.classList.toggle('on', b.dataset.room === mode));
      let st = document.getElementById('lbRoomNow'); if (!st) { const acts = box2.querySelector('[data-room]')?.parentNode; if (!acts) return; acts.insertAdjacentHTML('afterend', '<p id="lbRoomNow" class="lb-roomnow"></p><p id="lbRoomAsk" class="lb-roomask"></p>'); st = document.getElementById('lbRoomNow'); }
      st.textContent = 'Now: ' + ({ pre: 'Pre-race lobby', cool: 'Cooldown room', closed: 'Closed' }[rm] || rm) + (mode === 'auto' ? ' (automatic)' : ' (set by an admin)'); };
    const reRx = id => { const el = document.querySelector('.lb-rx[data-rx="' + id + '"]'); if (el) el.outerHTML = rbar(id); };
    // tonight's result, as soon as it's saved (provisional first) (Mark, 15 Dec 2026)
    const drawRes = () => { const el = document.getElementById('lbRes'); if (!el) return; const res = DB.results.filter(x => x.season === u.season && x.round === u.round && x.position >= 1);
      if (!res.length) { el.innerHTML = ''; return; } const race = DB.races.find(x => x.season === u.season && x.round === u.round), prov = race?.provisional;
      el.innerHTML = card('Tonight\'s result', (prov ? '<p class="lb-prov">Provisional</p>' : '') + '<ol class="lb-res">' + res.sort((a, b) => a.position - b.position).slice(0, 10).map(x => '<li><b>P' + x.position + '</b>' + flag(x.driver) + '<span style="color:' + colour(normTeam(x.team || '')) + '">' + esc(dn(x.driver)) + '</span></li>').join('') + '</ol><div class="hub-actions"><a class="hub-btn" href="' + raceUrl(u) + '">Full result</a></div>'); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'hello') { me = m.me; reacts = m.reacts || {}; window.lbAims = m.aims || {}; window.lbLive = m.live || []; pinned(m.pins || (m.pin ? [m.pin] : [])); drawRes(); const b = box(); if (b) b.innerHTML = m.msgs.length ? '' : '<p class="muted">No messages yet. Say hello.</p>'; add(m.msgs.map(line).join(''), true); setRoom(m.room); people(m.people); live(m.live);
        if (me.muted) document.getElementById('lbErr').textContent = 'An admin has paused your messages for tonight.';
        if (me.admin) document.getElementById('lbAdmin').innerHTML = card('Admin', '<p class="muted small">Only admins see this. Rooms open and close by themselves; switch here if the night runs late.</p><div class="hub-actions">' + [['auto', 'Automatic'], ['pre', 'Pre-race'], ['cool', 'Cooldown'], ['closed', 'Close']].map(([k, l]) => '<button class="hub-btn" type="button" data-room="' + k + '">' + l + '</button>').join('') + '</div>') + '<div id="lbFacts"></div>'; if (me.admin) { lobbyAdminFacts(u); roomMode(m.mode, m.room); } }
      else if (m.type === 'msg') { add(line(m.m), atEnd() || m.m.uid === me.id); if (mentionsMe(m.m)) ping(); }
      else if (m.type === 'pins') pinned(m.pins);
      else if (m.type === 'pin') pinned(m.pin ? [m.pin] : []);
      else if (m.type === 'react') { reacts[m.id] = m.r; reRx(m.id); }
      else if (m.type === 'del') document.querySelector('.d2-lb-m[data-id="' + m.id + '"]')?.remove();
      else if (m.type === 'people') people(m.people);
      else if (m.type === 'live') { live(m.live); people(lastPeople); }
      else if (m.type === 'aims') { window.lbAims = m.aims || {}; people(lastPeople); document.dispatchEvent(new Event('pfrl-aims')); }
      else if (m.type === 'room') { const b = box(); if (b) b.innerHTML = ''; add(m.msgs.map(line).join(''), true); setRoom(m.room); roomMode(m.mode, m.room); }
      else if (m.type === 'muted') document.getElementById('lbErr').textContent = m.on ? 'An admin has paused your messages for tonight.' : '';
      else if (m.type === 'error' || m.type === 'ok') { const el = document.getElementById('lbErr'); if (el) { el.textContent = m.text; setTimeout(() => { if (el.textContent === m.text) el.textContent = ''; }, 4000); } } };
    ws.onclose = () => { if (lobbyWs !== ws) return; const b = box(); if (!b) return; document.getElementById('lbErr').textContent = 'Reconnecting…'; setTimeout(() => { if (document.getElementById('lbMsgs') && lobbyWs === ws) lobbyConnect(u); }, 3000); };
    lobbyClock(); const rt = setInterval(() => { if (!document.getElementById('lbRes')) return clearInterval(rt); drawRes(); }, 60000);
    if (!document.getElementById('lbText')?.dataset.at) { const ti = document.getElementById('lbText'), form = document.getElementById('lbForm'); ti.dataset.at = '1'; let list = [], pick = 0;
      const opts = () => [...lobbyAtList(), ...['Cadillac', 'Mercedes', 'Racing Bulls', 'Alpine', 'Red Bull', 'Ferrari', 'Williams', 'Aston Martin', 'Audi', 'McLaren', 'Haas'].map(t => ({ v: t, c: colour(t), k: 'team' })), { v: 'Admin', c: '#FF5F00', k: 'staff' }];
      const box = document.createElement('ul'); box.className = 'lb-at'; box.hidden = true; form.style.position = 'relative'; form.appendChild(box);
      const word = () => { const pos = ti.selectionStart, m = /(^|\s)@([^@\s]*)$/.exec(ti.value.slice(0, pos)); return m ? { at: pos - m[2].length - 1, q: m[2].toLowerCase(), pos } : null; };
      const show = () => { const w = word(); if (!w) { box.hidden = true; return; } list = opts().filter(o => o.v.toLowerCase().replace(/\s/g, '').startsWith(w.q.replace(/\s/g, '')) || o.v.toLowerCase().includes(w.q)).slice(0, 7); pick = 0;
        box.hidden = !list.length; box.innerHTML = list.map((o, i) => '<li data-i="' + i + '"' + (i === pick ? ' class="on"' : '') + '><b style="color:' + o.c + '">@' + esc(o.v) + '</b><small>' + o.k + '</small></li>').join(''); };
      const choose = i => { const w = word(), o = list[i]; if (!w || !o) return; ti.value = ti.value.slice(0, w.at) + '@' + o.v + ' ' + ti.value.slice(w.pos); const c = w.at + o.v.length + 2; ti.setSelectionRange(c, c); box.hidden = true; ti.focus(); };
      ti.addEventListener('input', show); ti.addEventListener('click', show);
      ti.addEventListener('keydown', e => { if (box.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length; box.querySelectorAll('li').forEach((li, i) => li.classList.toggle('on', i === pick)); } else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(pick); } else if (e.key === 'Escape') box.hidden = true; });
      box.addEventListener('mousedown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); choose(+li.dataset.i); } });
      ti.addEventListener('blur', () => setTimeout(() => { box.hidden = true; }, 150)); }
    document.getElementById('lbForm').onsubmit = e => { e.preventDefault(); const t = document.getElementById('lbText'); if (t.value.trim() && ws.readyState === 1) { ws.send(JSON.stringify({ type: 'say', text: t.value })); t.value = ''; } };
    if (!window.lbCardWired) { window.lbCardWired = 1; document.addEventListener('click', e => { const a = e.target.closest('[data-dcard]'); if (!a || !a.closest('#lbMsgs, #lbPin, #lbPeople')) return; e.preventDefault(); lobbyDriverCard(a.dataset.dcard, u); }); }
    document.querySelector('.d2-lobby').onclick = e => { const t = e.target.closest('button'); if (!t || ws.readyState !== 1) return;
      if (t.id === 'lbStream') { if (!t.dataset.on && !myStream) { document.getElementById('lbErr').textContent = 'Add your Twitch, YouTube or Kick channel in My links first.'; return; } ws.send(JSON.stringify({ type: 'live', on: !t.dataset.on, url: myStream })); }
      else if (t.dataset.del) ws.send(JSON.stringify({ type: 'del', id: Number(t.dataset.del) }));
      else if (t.dataset.pin) ws.send(JSON.stringify({ type: 'pin', id: Number(t.dataset.pin) }));
      else if (t.dataset.unpin) ws.send(JSON.stringify({ type: 'unpin', id: Number(t.dataset.unpin) }));
      else if (t.dataset.react) ws.send(JSON.stringify({ type: 'react', id: Number(t.dataset.react), e: t.dataset.e }));
      else if (t.dataset.pick) { document.querySelectorAll('.lb-rpick').forEach(x => x.remove()); t.insertAdjacentHTML('afterend', '<span class="lb-rpick">' + EMO.map(e => '<button type="button" class="lb-r" data-react="' + t.dataset.pick + '" data-e="' + e + '">' + emo(e) + '</button>').join('') + '</span>'); return; }
      else if (t.dataset.mute) ws.send(JSON.stringify({ type: 'mute', uid: t.dataset.mute, on: true }));
      else if (t.dataset.room) { if (t.classList.contains('on')) return; const lab = t.textContent, el = document.getElementById('lbRoomAsk'); if (!el) return;
        el.innerHTML = 'Switch the lobby to <b>' + esc(lab) + '</b>? Everyone in it will see the change. <button type="button" class="hub-btn primary" data-roomgo="' + t.dataset.room + '">Yes, switch</button><button type="button" class="hub-btn" data-roomno>Cancel</button>'; }
      else if (t.dataset.roomgo) { ws.send(JSON.stringify({ type: 'room', room: t.dataset.roomgo })); const el = document.getElementById('lbRoomAsk'); if (el) el.innerHTML = ''; }
      else if (t.hasAttribute('data-roomno')) { const el = document.getElementById('lbRoomAsk'); if (el) el.innerHTML = ''; } };
  }
  addEventListener('hashchange', () => { if (!/^#lobby/.test(location.hash) && lobbyWs) { const w = lobbyWs; lobbyWs = null; try { w.close(); } catch { } } });

  // ---------- your links (Mark, 11 Dec 2026): stream and socials on your driver page and in the lobby ----------
  const LINK_SITES = [['twitch', 'Twitch'], ['youtube', 'YouTube'], ['kick', 'Kick'], ['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['x', 'X']];
  function linksPage() {
    const head = '<div class="hub-page-head"><div class="hub-crumbs"><a href="#explore">More</a></div><h1>Your stream and socials</h1><p class="muted">Add the channels you stream on and your social accounts. They show on your driver page and in the race lobby, so people can find and follow you.</p></div>';
    if (!ONE_SITE) return head + card('Your links', '<p class="muted">Add your links on the members site, where you sign in with Discord.</p>');
    setTimeout(() => { const f = document.getElementById('lkForm'); if (!f) return;
      fetch('/api/my-links').then(r => r.status === 401 ? (f.innerHTML = '<p class="muted">Sign in with Discord first.</p><a class="hub-btn primary" href="/auth/login?next=%2F">Sign in</a>', null) : r.json()).then(j => { if (j) for (const [k, v] of Object.entries(j.links || {})) if (f[k]) f[k].value = v; }).catch(() => { });
      f.onsubmit = e => { e.preventDefault(); const body = Object.fromEntries(LINK_SITES.map(([k]) => [k, f[k].value])); const out = document.getElementById('lkOut'); out.textContent = 'Saving…';
        fetch('/api/my-links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()).then(j => { out.textContent = j.error || (j.shown ? 'Saved. They now show on your driver page.' : 'Saved. They will show on your driver page once your Discord account is linked to your driver.'); try { delete window.pfrlLinks; } catch { } }).catch(() => { out.textContent = 'Something went wrong. Try again.'; }); }; }, 0);
    return head + card('Your links', '<form id="lkForm" class="d2-lk">' + LINK_SITES.map(([k, l]) => '<label><span>' + l + '</span><input name="' + k + '" autocomplete="off" placeholder="your name or the full address" maxlength="80"></label>').join('') + '<div class="hub-actions"><button class="hub-btn primary" type="submit">Save</button></div><p id="lkOut" role="status" class="muted"></p></form><p class="d2-note">Leave a box empty to remove that link. Only these sites can be added.</p>');
  }
  // a driver's links on their page (filled in after the page shows)
  function driverLinks(name) {
    if (!ONE_SITE) return '';
    setTimeout(() => { (window.pfrlLinks ??= fetch('/data/driver-links.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
      window.pfrlLinks.then(all => { const el = document.querySelector('.d2-dlinks[data-d="' + CSS.escape(name) + '"]'), l = all?.[name] || all?.[String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')]; if (!el || !l) return;
        el.innerHTML = LINK_SITES.filter(([k]) => l[k] && /^https:\/\/(twitch\.tv|youtube\.com|kick\.com|tiktok\.com|instagram\.com|x\.com)\//.test(l[k])).map(([k, t]) => '<a class="hub-btn d2-dl ' + k + '" href="' + esc(l[k]) + '" target="_blank" rel="noopener nofollow">' + t + '</a>').join(''); }); }, 0);
    return '<div class="hub-actions d2-dlinks" data-d="' + esc(name) + '"></div>';
  }
  // Get involved (Mark, 11 Dec 2026): "there must be opportunities to contribute, and they must be clear and obvious"
  // "Your race week" (Mark, 12 Dec 2026: drivers must be able to see what they can do and when). Signed-in members only:
  // the season setup (helmet and signature, kept all season for the graphics) with a tick when done, then this week in order,
  // each with what's open right now. Only check-in and the race itself are required.
  async function fillWeek(nx) {
    const box = document.getElementById('d2-week'); if (!box || !ONE_SITE) return;
    const me = await (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)); if (!me) return;
    // already signed in: no Sign in button (Mark, 12 Dec 2026), just who you're signed in as
    document.querySelectorAll('.d2-welcome .d2-discord').forEach(a => { const t = document.createElement('span'); t.className = 'd2-signedin'; t.textContent = 'Signed in as ' + (me.name || 'a PFRL member'); a.replaceWith(t); });
    const who = await fetch('/api/whoami').then(r => r.ok ? r.json() : null).catch(() => null), id = who?.driver || who?.id || who;
    // signed in but this device doesn't know your driver yet: pick it up from your account, once (shows your own Home)
    let stored = ''; try { stored = localStorage.getItem(myDriverKey) || ''; } catch { }
    if (!stored && who?.driver && location.hash.replace('#', '') in { '': 1, home: 1 }) { location.hash = '#me/' + encodeURIComponent(who.driver) + '/' + encodeURIComponent(who.name || ''); return; }
    const [helmet, sig, links] = await Promise.all([typeof id === 'string' ? fetch('/p/helmet/' + encodeURIComponent(id) + '?top').then(r => r.ok).catch(() => false) : false,
      fetch('/api/driver-signature').then(r => r.ok ? r.json() : null).catch(() => null), fetch('/api/my-links').then(r => r.ok ? r.json() : null).catch(() => null)]);
    if (!document.body.contains(box)) return;
    // "Make it yours" strip at the very top (Mark, 12 Dec 2026: something near the top that makes people want to add their bits)
    // "Since you were last here" (Mark, 14 Dec 2026): new fires and star ratings on your helmets
    fetch('/api/my-activity').then(r => r.ok ? r.json() : null).then(a => { const box = document.getElementById('d2-yours'); if (!a?.driver || !box) return;
      let seen = null; try { seen = JSON.parse(localStorage.getItem('pfrl.seen') || 'null'); } catch { }
      const nf = seen ? Math.max(0, a.fires - seen.fires) : a.fires, nr = seen ? Math.max(0, a.ratings - seen.ratings) : a.ratings;
      try { localStorage.setItem('pfrl.seen', JSON.stringify({ fires: a.fires, ratings: a.ratings })); } catch { }
      if (!nf && !nr) return;
      const bits = [nf ? '<img src="/assets/brand/pfrl-fire.gif" alt="" width="22" height="22"> <b>' + nf + '</b> new fire' + (nf === 1 ? '' : 's') : '', nr ? '<span class="d2-act-star">★</span> <b>' + nr + '</b> new star rating' + (nr === 1 ? '' : 's') : ''].filter(Boolean).join(' and ');
      box.insertAdjacentHTML('afterbegin', '<a class="d2-activity" href="/gallery?mine=1">' + (seen ? 'Since you were last here: ' : 'Your helmets so far: ') + bits + ' on your helmets. See them →</a>'); }).catch(() => { });
    const top = document.getElementById('d2-yours');
    // signed in but not a PFRL driver: point them at the sign-up instead of helmet set-up (Mark, 26 Dec 2026 overview)
    if (top && !who?.driver) top.innerHTML = '<section class="d2-yours"><div class="d2-yours-l"><span class="d2-tab">Want to race?</span><b>Sign up for a full-time seat or as a reserve. Staff get back to you on Discord.</b></div><div class="d2-yours-r"><a class="d2-yours-i" href="/driversignup"><i>+</i>Sign up to race</a><a class="d2-yours-i" href="#join"><i>?</i>How joining works</a></div></section>';
    else if (top) { const items = [['Helmet', helmet, STUDIO + '/studio'], ['Signature', !!sig, STUDIO + '/studio'], ['Stream and socials', Object.keys(links?.links || {}).length > 0, '#links']], done = items.filter(i => i[1]).length;
      if (done === items.length) { top.innerHTML = ''; } else // all three done: the strip goes (Mark, 16 Dec 2026: "once done this can go")
      top.innerHTML = '<section class="d2-yours' + (done === items.length ? ' all' : '') + '"><div class="d2-yours-l"><span class="d2-tab">Make it yours</span><b>' + (done === items.length ? 'All set. Your helmet and signature are on your cards all season.' : 'Add your helmet, signature and stream. They show on your driver page and award cards all season.') + '</b></div>' +
        '<div class="d2-yours-r">' + items.map(([t, ok, href]) => '<a class="d2-yours-i' + (ok ? ' ok' : '') + '" href="' + href + '"><i>' + (ok ? '✓' : '+') + '</i>' + t + '</a>').join('') + '<span class="d2-yours-n">' + done + ' of ' + items.length + '</span></div></section>'; }
    const S = nx ? Date.parse(nx.start) : NaN, now = Date.now(), day = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const lobbyFrom = nx ? ukNoon(nx.start) : NaN, coolTo = S + 16 * 3600e3, raceEnd = S + 100 * 60e3;
    const set = (done, title, why, href, btn) => '<li class="d2-wk-i' + (done ? ' done' : '') + '"><span class="d2-wk-tick">' + (done ? '✓' : '') + '</span><span class="d2-wk-t"><b>' + title + '</b><small>' + why + '</small></span>' +
      (done ? '<a class="d2-wk-go ghost" href="' + href + '">Change</a>' : '<a class="d2-wk-go" href="' + href + '">' + btn + '</a>') + '</li>';
    const row = (when, title, why, state, href, btn, must) => '<li class="d2-wk-r' + (state === 'now' ? ' now' : state === 'past' ? ' past' : state === 'todo' ? ' todo' : '') + '"><span class="d2-wk-when">' + when + '</span><span class="d2-wk-t"><b>' + title + (must ? ' <em>Required</em>' : '') + '</b><small>' + why + '</small></span>' +
      (state === 'now' && href ? '<a class="d2-wk-go" href="' + href + '">' + btn + '</a>' : state === 'now' ? '<span class="d2-wk-open">Open now</span>' : '') + '</li>';
    const st = (a, b) => now >= a && now < b ? 'now' : now >= b ? 'past' : '';
    const hm = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const nextUp = []; const row0 = row; const rowN = (when, title, why, state, ...r) => { if (state !== 'past') nextUp.push({ when, title, state }); return row0(when, title, why, state, ...r); };
    // Your race week, rebuilt (Mark, 1 Jan 2027: "not all relevant … looks shit"): only what matters to this driver, one line each.
    // Done steps drop off (interview sent, checked in); league counts are not shown here.
    const dayT = t => new Date(t).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', '');
    const week = nx ? [
      rowN('Now', 'Your interview', '<span id="d2WkIv"></span>', 'todo', '/interview', 'Answer'),
      rowN('By ' + hm(S - 4 * 36e5), 'Check in on Discord', '<span id="d2Checkin"></span>', 'todo', '', ''),
      rowN(dayT(lobbyFrom), 'Race lobby opens', '', st(lobbyFrom, raceEnd), '#lobby', 'Join'),
      rowN(dayT(S - 3.25 * 3600e3), 'Helmet of the week vote', '', st(S - 3.25 * 3600e3, S + 20.75 * 3600e3), STUDIO + '/gallery', 'Vote'),
      rowN(dayT(S), 'Lights out', '', st(S - 30 * 60e3, raceEnd), '#lobby', 'Lobby'),
      rowN(dayT(S + 105 * 60e3).replace(/\d\d:\d\d$/, '22:00'), 'Incident reports open', '', st(S - 30 * 60e3, S + 4 * 864e5), STUDIO + '/incidents', 'Report'),
      rowN(dayT(S + 2 * 864e5).replace(/\d\d:\d\d$/, '20:00'), 'Race review', '', '', '', '')] : [];
    // shut, it still says what's next; it opens by itself on race day (Mark, 1 Jan 2027)
    const whenTxt = w => /^\d/.test(w) ? new Date(S).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'Europe/London' }) + ' ' + w : w;
    const nu = nextUp.find(x => x.title !== 'Your interview' && !(window.pfrlIn && x.title === 'Check in on Discord')), raceDay = nx && new Date(S).toDateString() === new Date().toDateString();
    const teaser = nu ? '<p class="d2-wk-next d2-wknext">' + (nu.state === 'now' ? 'Now: ' : 'Next: ') + '<b>' + nu.title + '</b>' + (nu.title === 'Check in on Discord' ? ' by ' + new Date(S - 4 * 36e5).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ' · ' + whenTxt(nu.when)) + '</p>' : '';
    window.pfrlWkRedo = () => { if (!window.pfrlIn || window.pfrlWkDone) return; window.pfrlWkDone = 1; const li = document.getElementById('d2Checkin')?.closest('li'); li?.remove(); const t = document.querySelector('.d2-wknext'), n2 = nextUp.find(x => x.title !== 'Your interview' && x.title !== 'Check in on Discord'); if (t && n2) t.innerHTML = (n2.state === 'now' ? 'Now: ' : 'Next: ') + '<b>' + n2.title + '</b> · ' + whenTxt(n2.when); };
    setTimeout(() => window.pfrlWkRedo(), 0);
    box.innerHTML = (raceDay ? card : fcard)('Your race week', teaser +
      /* the season setup lives in the Make it yours strip at the top, so it isn't shown twice */
      (nx ? '<ol class="d2-wk-list d2-wk2">' + week.join('') + '</ol>' : ''));
    if (nx && ONE_SITE) fillCheckin();
    // the interview in the race week list (Mark, 31 Dec 2026): open now with progress, or sent
    (window.pfrlIv ??= fetch('/api/interview').then(r => r.ok ? r.json() : null).catch(() => null)).then(d => { const el = document.getElementById('d2WkIv'), li = el?.closest('li'); if (!li) return;
      const x = (d?.items || []).find(y => y.open) || (d?.items || [])[0]; if (!x) { li.remove(); return; }
      const ans = (x.answers || []).filter(a => String(a || '').trim()).length, n = (x.questions || []).length;
      if (x.sentAt || !x.open) { li.remove(); return; } /* done: drops off the race week */
      el.textContent = x.sentAt ? 'Sent ✓ Thanks! It goes in the preview' : x.open ? ans + ' of ' + n + ' answered' + (x.replyBy ? ', reply by ' + new Date(x.replyBy).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '') : 'Closed';
      if (x.open) { li.classList.add(x.sentAt ? 'past' : 'now'); if (!x.sentAt) li.insertAdjacentHTML('beforeend', '<a class="d2-wk-go" href="/interview">' + (ans ? 'Carry on' : 'Answer') + '</a>'); } else li.classList.add('past'); });
  }
  function involved(where) {
    const it = (href, title, text, ext) => '<a class="d2-gi" href="' + href + '"' + (ext && !ONE_SITE ? ' target="_blank" rel="noopener"' : '') + '><b>' + title + '</b><span>' + text + '</span></a>';
    return fcard('Get involved', '<p class="d2-wk-next">Photos, helmet vote, graphics, watch</p><div class="d2-gis">' +
      it(STUDIO + '/photos', 'Race photos', 'Approved shots go on the race page', 1) +
      it(STUDIO + '/gallery', 'Vote on helmets', 'Like the best in the gallery', 1) +
      (ONE_SITE ? it('/my-graphics', 'Your graphics', 'Your Discord profile picture and helmet card') : '') + // Mark, 1 Jan 2027
      (ONE_SITE ? it('/watch', 'Watch the race', 'Every driver\'s onboard on one screen') : '') + // Watch (Mark, 17 Dec 2026)
      '</div>'); // four only (Mark, 1 Jan 2027): helmet, interview, lobby, socials and feedback are already on Home, in the race week and in the header
  }
  function morePage() {
    const s = current, item = (href, title, text) => '<a class="d2-menu-item" href="' + href + '"><b>' + title + '</b><span>' + text + '</span></a>';
    // phones have no top menu, so staff pages go at the top of More (Mark, 14 Dec 2026: Lynx couldn't find the Booth)
    if (ONE_SITE) setTimeout(() => (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)).then(me => {
      const el = document.getElementById('d2MoreStaff'); if (!el || !me) return;
      const L = [];
      if (me.commentator || me.helmetAdmin) L.push(item('#booth', 'Comms box', 'Stories, battles, helmets and stats for the commentary'));
      if (me.steward || me.helmetAdmin) L.push(item(STUDIO + '/stewards', "Stewards' room", 'Incident reports and decisions'));
      if (me.helmetAdmin) L.push(item('/admin', 'Admin (League office)', 'Results, helmets, photos, ideas and messages'));
      if (me.helmetAdmin) L.push(item('/interviews', 'Interviews', 'Questions, replies and the articles'), item('/factsheets', 'Fact sheets', 'Facts and replies for the Articles chat')); // used every week (Mark, 1 Jan 2027)
      if (L.length) el.innerHTML = card('Staff', '<div class="d2-menu d2-staffmenu">' + L.join('') + '</div>'); // staff in PFRL orange (Mark, 31 Dec 2026)
    }), 0);
    // More is short now (Mark, 1 Jan 2027: "More shouldn't have this much"; "maybe even have that as the admin tab"): staff tools for
    // staff (the tab is called Admin for them), and the league guide and the site's small print for everyone. My driver page, graphics and
    // notifications are on Home; Every circuit, All-time records and Compare are buttons on Calendar, Standings and Drivers.
    let me = ''; try { me = localStorage.getItem(myDriverKey) || ''; } catch { }
    if (ONE_SITE) setTimeout(() => (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)).then(u => {
      if (u && (u.commentator || u.steward || u.helmetAdmin)) { const h = document.querySelector('.hub-page-head h1'); if (h && h.textContent === 'More') h.textContent = 'Admin'; }
      if (u) document.querySelectorAll('.d2-menu-item[href="#join"]').forEach(a => a.remove()); }), 0);
    // notifications switch lives here, not on Home (Mark, 1 Jan 2027)
    if (ONE_SITE) setTimeout(() => { const el = document.getElementById('d2MorePush'); if (!el) return; window.pfrlPush?.state().then(st => { if (st === 'no' || !window.pfrlPush) return; el.innerHTML = card('Notifications', '<div class="d2-push" id="d2MorePushIn"></div>'); window.pfrlPush.mount(document.getElementById('d2MorePushIn')); }); }, 0);
    return '<div class="hub-page-head"><h1>More</h1></div><div id="d2MoreStaff"></div><div id="d2MorePush"></div>' +
      card('PFRL', '<div class="d2-menu">' + (me && me !== '__league' ? '' : item('#join', 'Join PFRL', 'How the league works, the trial and how to sign up')) + item('#league', 'League guide', 'Racing rules, race day times, points, lobby settings, penalties and staff') + item('#rules', 'Site rules', 'Not official F1, results, uploads and credits') + item('#privacy', 'Privacy', 'What the site keeps and how to remove it') + item('#contact', 'Contact', 'Questions, corrections and removals') + '</div>') +
      (DEMO ? card('Demo only', '<div class="d2-menu">' + item('admin.html', 'Admin (League office)', 'What admins see once the site is live') + '</div>') : '');
  }
  // Older pages: a small Provisional line instead of the big notice
  function provLine() {
    const rr = DB.races.filter(r => r.provisional);
    return rr.length ? '<p class="d2-provline"><span class="d2-prov">Provisional</span>Includes ' + rr.map(r => esc(articleRaceNames?.[r.season + '-' + r.round] || r.event) + ' R' + r.round).join(', ') + '. Totals may change after stewarding.</p>' : '';
  }

  // Practice tools: demo only for now (Mark, 10 Dec). Hidden on the live site, shown on the preview and test copies.
  const DEMO = location.hostname !== 'markwatson23.github.io' && !ONE_SITE;
  // ---------- routing ----------
  const coreRoute = archiveRoute;
  archiveRoute = function () {
    const h = decodeURIComponent(location.hash.slice(1)), p = h.split('/');
    if (p[0] === 'me') return signedIn(p[1], p.slice(2).join('/'));
    // old addresses forward to the one page that now does that job (so old links never break)
    const go = to => { history.replaceState(null, '', location.pathname + location.search + to); return archiveRoute(); };
    if (h === 'mypaddock') return go('#home');
    if (h === 'section/race') return go('#races');
    if (/^section\/championship(\/\d+)?$/.test(h)) return go('#standings' + (p[2] ? '/' + p[2] : ''));
    if (h === 'section/driver') return go('#drivers');
    if (h === 'section/records') return go('#records');
    if (h === 'section/circuit') return go('#circuits');
    if (h === 'section/overview' || h === 'paddock') return go('#explore');
    if (p[0] === 'profile' && p[1]) return go('#driver/' + encodeURIComponent(p[1]));
    if (p[0] === 'teammate' && p[1]) { const y = Number(p[2]) || current, d = stable(y).drivers.find(x => x.name === p[1]); return go(d ? teamUrl(d.team, y) : '#driver/' + encodeURIComponent(p[1])); }
    if (h === 'explore') return morePage();
    if (p[0] === 'lobby') return lobbyPage(p[1]);
    if (h === 'links') return linksPage();
    if (h === 'booth' || h === 'booth/new') return boothNew(); // the new Booth is the main one (Mark, 14 Dec 2026)
    if (h === 'join' || h === 'about') return joinPage();
    if (p[0] === 'league') return leaguePage(p[1]);
    if (p[0] === 'community') { setTimeout(() => { location.hash = '#home'; }, 0); return ''; } // Community removed (Mark, 15 Dec 2026)
    if (h === 'privacy') return privacyPage();
    if (h === 'rules') return rulesPage();
    if (h === 'contact') return contactPage();
    if (h === 'practice' && !DEMO) return go('#explore');
    if (h === 'records' || h === 'circuits') return go(h === 'records' ? '#standings/all' : '#races/all');
    if (p[0] === 'records') return recordsPage(['gained', 'achievements', 'sheet'].includes(p[1]) ? p[1] : 'career', p[2]);
    if (h === 'section/compare') return go('#compare');
    if (p[0] === 'compare') { // one page now (Mark, 10 Dec): Compare opens the head-to-head with two drivers chosen
      // before a season's first race, last season's table (23 Dec 2026: Compare opened an empty menu)
      const cs = DB.results.some(r => r.season === current && r.round >= 1) ? current : Math.max(...DB.results.filter(r => r.round >= 1).map(r => r.season));
      const st = stable(cs).drivers, mine = driverNames.includes(p[1]) ? p[1] : myD(), i = st.findIndex(d => d.name === mine);
      const A = i >= 0 ? mine : st[0]?.name, B = i > 0 ? st[i - 1].name : st[1]?.name;
      return go('#group/' + encodeURIComponent(A) + '|' + encodeURIComponent(B) + '/all'); // up to five drivers (Mark, 14 Dec 2026)
    }
    // anything that doesn't exist gets the friendly Not found page (visitors, old or mistyped links)
    if (!KNOWN_ROUTES.has(p[0])) return notFound();
    if (['races', 'standings', 'drivers'].includes(p[0]) && p[1] && p[1] !== 'all' && !seasons.includes(Number(p[1]))) return notFound('season');
    if (p[0] === 'team' && p[1] && !DB.results.some(r => normTeam(r.team) === normTeam(p[1])) && !['cadillac', 'mercedes', 'racingbulls', 'alpine', 'redbull', 'ferrari', 'williams', 'astonmartin', 'audi', 'mclaren', 'haas'].includes(decodeURIComponent(p[1]).toLowerCase().replace(/[^a-z]/g, ''))) return notFound('team');
    const oldName = p[0] === 'circuit' && Object.keys(window.PFRL_EVENT_RENAME || {}).find(k => k.toLowerCase() === String(p[1]).toLowerCase());
    if (oldName) return go('#circuit/' + encodeURIComponent(window.PFRL_EVENT_RENAME[oldName])); // old #circuit/China links
    if (p[0] === 'circuit' && p[1]) { const nxr = nextRace(), sqc = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''), isNext = nxr && sqc(nxr.event) === sqc(decodeURIComponent(p[1]));
      if (isNext) setTimeout(fillCiCircuit, 0); const ciBox = isNext ? '<div id="ciCircuit"></div>' : '';
      const out = circuitHub(p[1]); if (out) return out + ciBox;
      const ev = decodeURIComponent(p[1]), sq_ = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''), all = [...(typeof preSeasonRaces !== 'undefined' ? preSeasonRaces : []), ...(typeof upcomingRaces !== 'undefined' ? upcomingRaces : [])].filter(u => sq_(u.event) === sq_(ev));
      if (!all.length) return notFound('circuit');
      return '<div class="hub-page-head"><div class="hub-crumbs"><a href="#races/all">Every circuit</a></div><h1>' + tflag(all[0].event) + esc(all[0].event) + '</h1><p class="muted">No PFRL championship race here yet.</p></div>' +
        ciBox + card('On the calendar', '<ul class="booth-list">' + all.sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).map(u => '<li><b>' + (u.round >= 90 ? '<a href="#races/' + u.season + '/ps' + (u.round - 90) + '">Season ' + u.season + ' pre-season ' + (u.round - 90) + '</a>' : 'Season ' + u.season + ' round ' + u.round) + '</b> · ' + esc(ukTime(u.start)) + (u.round >= 90 ? ' · no points' : '') + '</li>').join('') + '</ul>'); }
    if (p[0] === 'overtaking') return go('#records/gained' + (p[1] ? '/' + p[1] : ''));
    if (p[0] === 'group' && p[1]) { const out = groupHub(decodeURIComponent(p[1]).split('|'), p[2] || 'all'); if (out) return out; }
    if (p[0] === 'rivalry' && p.length >= 3) { const out = rivalryHub(p[1], p[2], p[3] || 'all'); if (out) return out; }
    if (p[0] === 'rankings') return go('#standings'); // Power Rankings removed (Mark, 10 Dec)
    if (h === 'leaderboard') return go('#records/achievements');
    if (p[0] === 'achievements' && p[1]) { const out = achievementsHub(p[1]); if (out) return out; }
    if (p[0] === 'progress') return go('#standings/' + (p[1] || current) + (p[2] === 'teams' ? '/teams' : ''));
    if (p[0] === 'teamvs' && p[2]) { const out = teamVsHub(p[1], p[2], p[3]); if (out) return out; }
    if (p[0] === 'team' && p[1]) { const out = teamHub(p[1], p[2]); if (out) return out; }
    if (p[0] === 'stakes') return go('#standings/' + (Number(p[1]) || current));
    if (h === 'circuits') return circuitsPage();
    if (h === '' || h === 'home') return home();
    // #races/13/ps2: the Calendar, scrolled to that pre-season race's result (Mark, 30 Dec 2026: Full result went to the top of the Calendar)
    if (p[0] === 'races' && /^ps\d+$/.test(p[2] || '')) { const k = p[2]; setTimeout(function look(n = 0) { const el = document.getElementById('pre-' + k) || (n > 20 && document.getElementById('pracBox')); if (el && el.offsetHeight) { if (el.tagName === 'DETAILS') el.open = true; el.scrollIntoView({ block: 'start' }); el.classList.add('d2-flash'); } else if (n < 40) setTimeout(() => look(n + 1), 150); }, 50); return races(p[1]); }
    if (p[0] === 'races' || h === 'section/race') return races(p[1]);
    if (p[0] === 'standings' || h === 'section/championship') return standings(p[1], p[2]);
    if (p[0] === 'drivers') return drivers(p[1]);
    if (p[0] === 'article' && p[1] && p[2]) return article(Number(p[1]), Number(p[2]), p[3] === 'review' ? 'review' : 'preview');
    if (p[0] === 'teams') return go('#standings' + (p[1] ? '/' + p[1] : '')); // Teams list removed (Mark, 10 Dec)
    if (h === 'articles') return go('#races'); // Articles page removed (Mark, 10 Dec): every race in the Calendar has its articles
    if (p[0] === 'driver' && (p.length === 2 || p.length === 3)) { const out = driver(p[1], p[2]); return out || notFound('driver'); }
    // a pre-season race has its own full result page, from the saved pre-season results (Mark, 31 Dec 2026: Full result went to the calendar)
    if (p[0] === 'race' && p.length === 3 && Number(p[2]) >= 90 && !DB.races.some(r => r.season === Number(p[1]) && r.round === Number(p[2]))) { setTimeout(() => preRace(Number(p[1]), Number(p[2])), 0); return '<div id="preRace" aria-busy="true"><p class="muted">Loading the result…</p></div>'; }
    if (p[0] === 'race' && p.length === 3) { const out = race(Number(p[1]), Number(p[2])); return out || notFound('race'); }
    if (p[0] === 'driver' || p[0] === 'race') return notFound(p[0]);
    return coreRoute();
  };

  // every team and circuit page, whichever way it is built, ends with its pre-season races (31 Dec 2026)
  { const inner = archiveRoute; archiveRoute = function () { const out = inner.apply(this, arguments), p = decodeURIComponent(location.hash.slice(1)).split('/');
    if (typeof out !== 'string' || !out || !p[1] || !['team', 'circuit'].includes(p[0])) return out;
    const sq = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''), key = sq(p[1]);
    if (p[0] === 'circuit') setTimeout(() => fillPreList('d2PreList', x => sq(x.race.event) === key || sq(x.race.circuitId) === key || (typeof articleRaceNames !== 'undefined' && sq(articleRaceNames[x.race.season + '-' + x.race.round]) === key), 'Pre-season races here'), 0);
    else { const tn = normTeam(p[1]), pick = x => (x.results || []).some(y => normTeam(y.team) === tn);
      pick.rows = x => (x.results || []).filter(y => normTeam(y.team) === tn).sort((a, b) => (a.position || 99) - (b.position || 99)); setTimeout(() => fillPreList('d2PreList', pick, 'Pre-season races'), 0); }
    return out + '<div id="d2PreList"></div>'; }; }

  // ---------- one header and menu on every page ----------
  const MENU = [['#home', 'Home', /^(#|#home|#mypaddock)?$/], ['#races', 'Calendar', /^#(races|race|section\/race|circuit|lobby)\b/], ['#standings', 'Standings', /^#(standings|stakes|progress|team|teamvs|teams|records|leaderboard|overtaking)\b/], ['#drivers', 'Drivers', /^#(drivers|driver|profile|metric|achievements|teammate|compare|rivalry|group|section\/compare)\b/], ['#explore', 'More', /^#(explore|practice|paddock|join|about|league|community|privacy|rules|contact|booth|links)\b/]];
  const TABS = [['#home', 'Home'], ['#races', 'Calendar'], ['#standings', 'Standings'], ['#drivers', 'Drivers'], ['#explore', 'More']];
  // Back (Mark, 11 Dec 2026): goes to the page before on this site; someone who came straight from Discord goes up to the section page instead of leaving the site
  let navCount = 0; try { navCount = Number(sessionStorage.getItem('pfrl.navs')) || 0; } catch { }
  addEventListener('hashchange', () => { navCount++; try { sessionStorage.setItem('pfrl.navs', navCount); } catch { } });
  window.pfrlBack = () => { if (navCount > 0) { navCount -= 2; try { sessionStorage.setItem('pfrl.navs', Math.max(0, navCount)); } catch { } history.back(); return; }
    const on = MENU.find(([, , re]) => re.test(location.hash)); location.hash = on && on[0] !== location.hash ? on[0] : '#home'; };
  function shell() {
    if (document.getElementById('hubTop')) return;
    document.body.classList.add('hub', 'd2');
    const main = document.querySelector('main');
    const top = document.createElement('header'); top.id = 'hubTop'; top.className = 'hub-top';
    top.innerHTML = '<a class="hub-logo" href="#home" aria-label="PFRL home"><img src="assets/pfrl-logo.png" alt="PFRL"></a><nav aria-label="Main">' + MENU.map(([h, l]) => '<a href="' + h + '">' + l + '</a>').join('') + '<a class="d2-helmets" href="' + STUDIO + '/gallery"' + (ONE_SITE ? '' : ' target="_blank" rel="noopener"') + '>Helmets' + (ONE_SITE ? '' : ' ↗') + '</a></nav><a class="d2-helmets d2-helmets-phone" href="' + STUDIO + '/gallery"' + (ONE_SITE ? '' : ' target="_blank" rel="noopener"') + '>Helmets' + (ONE_SITE ? '' : ' ↗') + '</a>';
    // More drop-down with quick links (Mark, 14 Dec 2026), on a computer; "More" itself still opens the More page
    { const more = top.querySelector('nav a[href="#explore"]');
      if (more) { const L = [['#league', 'League guide'], ['#join', 'Join PFRL'], ['#standings/all', 'All-time records'], ['#compare', 'Compare drivers'], ['#races/all', 'Every circuit']]
          .concat(ONE_SITE ? [['/gallery', 'Helmet gallery'], ['/studio', 'Design your helmet'], ['/incidents', 'Report an incident'], ['#links', 'Your stream and socials']] : []).concat([['#contact', 'Contact']]);
        const wrap = document.createElement('span'); wrap.className = 'd2-more';
        more.replaceWith(wrap); wrap.appendChild(more);
        wrap.insertAdjacentHTML('beforeend', '<button type="button" class="d2-more-btn" aria-expanded="false" aria-label="More links">▾</button><div class="d2-more-menu" role="menu">' + L.map(([h, l]) => '<a role="menuitem" href="' + h + '">' + l + '</a>').join('') + '</div>');
        const btn = wrap.querySelector('.d2-more-btn'), set = on => { wrap.classList.toggle('open', on); btn.setAttribute('aria-expanded', on); };
        btn.onclick = e => { e.stopPropagation(); set(!wrap.classList.contains('open')); };
        wrap.querySelector('.d2-more-menu').onclick = () => set(false);
        document.addEventListener('click', e => { if (!wrap.contains(e.target)) set(false); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); }); } }
    // League office link for admins only (one site): asks the Studio who is signed in; nothing shows for anyone else
    // First visit (Mark, 14 Dec 2026: "I want the sign up to be really clear, maybe even a pop up"): once per device, for anyone not signed in
    if (ONE_SITE) (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)).then(me => {
      let seen = true; try { seen = !!(localStorage.getItem('pfrl.welcomed') || localStorage.getItem(myDriverKey)); } catch { }
      // signed in (e.g. from the helmet studio) but this device doesn't know their driver yet: pick it up once, so Home is theirs (21 Dec 2026)
      let known = true; try { known = !!localStorage.getItem(myDriverKey); } catch { }
      if (me && !known && /^(#home)?$/.test(location.hash)) { location.replace('/stats'); return; }
      if (me || seen || /^#(join|privacy)/.test(location.hash) || document.getElementById('d2Welcome')) return;
      const box = document.createElement('div'); box.id = 'd2Welcome'; box.className = 'd2-modal';
      box.innerHTML = '<div class="d2-modal-box" role="dialog" aria-modal="true" aria-labelledby="d2WelcomeT"><img src="assets/pfrl-logo.png" alt="" class="d2-modal-logo"><h2 id="d2WelcomeT">Welcome to PFRL</h2><p>Pure F1 Racing League: F1 sim racing on Discord, every Tuesday evening.</p>' +
        '<div class="d2-modal-opt"><b>Already a PFRL driver?</b><span>Sign in with Discord to see your own season, design your helmet and join the race night lobby.</span><a class="hub-btn d2-discord" href="/stats">Sign in with Discord</a></div>' +
        '<div class="d2-modal-opt"><b>New here and want to race?</b><span>Fill in the sign-up form, join our Discord and we\'ll arrange a short trial.</span><span class="d2-modal-btns">' + joinBtn('primary') + discordBtn() + '</span><a href="#join" class="d2-modal-more">How joining works</a></div>' +
        '<button type="button" class="d2-modal-close">Just looking</button></div>';
      const close = () => { try { localStorage.setItem('pfrl.welcomed', '1'); } catch { } box.remove(); removeEventListener('keydown', esc_); };
      const esc_ = e => { if (e.key === 'Escape') close(); };
      box.addEventListener('click', e => { if (e.target === box || e.target.closest('.d2-modal-close, a')) close(); });
      addEventListener('keydown', esc_);
      document.body.appendChild(box); box.querySelector('.d2-modal-box a')?.focus();
    });
    // The league stream goes live on a race night (Mark, 15 Dec 2026: "big pop up when stream goes live"): checked once a minute
    // from the lobby opening to the end of the cooldown; a big pop-up once per race per device, and the stream on Home while live
    if (ONE_SITE && lobbyOpen(lobbyRace()) && STREAM_CHANNEL && !window.pfrlLiveWatch) { window.pfrlLiveWatch = 1;
      const u = lobbyRace(), key = 'pfrl.livePop.' + u.season + '-' + u.round;
      const check = async () => { if (!lobbyOpen(lobbyRace())) return;
        const live = window.pfrlLive = !!(await fetch('/p/live').then(r => r.ok ? r.json() : null).catch(() => null))?.live;
        const hs = document.getElementById('d2HomeStream'); if (hs) hs.innerHTML = live && !hs.innerHTML ? streamCard('Live now: the PFRL stream') : live ? hs.innerHTML : '';
        let seen = false; try { seen = !!localStorage.getItem(key); } catch { }
        if (!live || seen || document.querySelector('.d2-modal')) return;
        const box = document.createElement('div'); box.className = 'd2-modal';
        box.innerHTML = '<div class="d2-modal-box lb-livepop" role="dialog" aria-modal="true" aria-labelledby="d2LiveT"><span class="lb-livebadge"><i></i>LIVE</span><h2 id="d2LiveT">The PFRL stream is live</h2><p>' + esc(u.event) + ' Grand Prix' + (upcomingRaces.some(x => x.season === u.season && x.round > u.round) ? '' : ', the Season ' + u.season + ' finale') + '. Watch it with the grid in the race lobby, or on Twitch.</p>' +
          '<span class="d2-modal-btns"><a class="hub-btn primary" href="#lobby">Watch in the lobby</a><a class="hub-btn" href="https://twitch.tv/' + STREAM_CHANNEL + '" target="_blank" rel="noopener">Open Twitch</a></span><button type="button" class="d2-modal-close">Not now</button></div>';
        const close = () => { try { localStorage.setItem(key, '1'); } catch { } box.remove(); removeEventListener('keydown', esc_); };
        const esc_ = e => { if (e.key === 'Escape') close(); };
        box.addEventListener('click', e => { if (e.target === box || e.target.closest('.d2-modal-close, a')) close(); });
        addEventListener('keydown', esc_); document.body.appendChild(box); box.querySelector('.d2-modal-box a')?.focus(); };
      check(); setInterval(check, 60000); }
    // The race lobby is open (Mark, 15 Dec 2026: "it should be more obvious when open, even a pop-up"): once per race night,
    // for signed-in members, on any page but the lobby itself
    if (ONE_SITE && lobbyOpen(lobbyRace())) (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)).then(me => {
      const u = lobbyRace(), key = 'pfrl.lobbyPop.' + u.season + '-' + u.round; let seen = false; try { seen = !!localStorage.getItem(key); } catch { }
      if (!me || seen || /^#lobby/.test(location.hash) || document.querySelector('.d2-modal')) return;
      const st = Date.parse(u.start), when = new Date(st).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
      const box = document.createElement('div'); box.className = 'd2-modal';
      box.innerHTML = '<div class="d2-modal-box" role="dialog" aria-modal="true" aria-labelledby="d2LobT"><span class="lb-lights red" aria-hidden="true">' + '<i></i>'.repeat(5) + '</span><h2 id="d2LobT">The ' + esc(u.event) + ' lobby is open</h2><p>' + (Date.now() < st ? 'Lights out at ' + when + ' (UK). ' : 'The race is on. ') + 'Chat with the grid, see everyone\'s helmets and who\'s streaming.</p>' +
        '<span class="d2-modal-btns"><a class="hub-btn primary" href="#lobby">Join the lobby</a></span><button type="button" class="d2-modal-close">Not now</button></div>';
      const close = () => { try { localStorage.setItem(key, '1'); } catch { } box.remove(); removeEventListener('keydown', esc_); };
      const esc_ = e => { if (e.key === 'Escape') close(); };
      box.addEventListener('click', e => { if (e.target === box || e.target.closest('.d2-modal-close, a')) close(); });
      addEventListener('keydown', esc_); document.body.appendChild(box); box.querySelector('.d2-modal-box a')?.focus();
    });
    if (ONE_SITE) (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)).then(me => { const nav = top.querySelector('nav'); if ((me?.commentator || me?.helmetAdmin) && !top.querySelector('.d2-booth')) nav?.insertAdjacentHTML('beforeend', '<a class="d2-booth" href="#booth">Comms box</a>'); if (me?.helmetAdmin && !top.querySelector('.d2-admin')) nav?.insertAdjacentHTML('beforeend', '<a class="d2-admin" href="/admin">Admin</a>');
      // Sign out (Mark, 14 Dec 2026), for anyone signed in, on phone and computer
      if (me && !top.querySelector('.d2-signout')) top.insertAdjacentHTML('beforeend', '<a class="d2-signout" href="/auth/logout">Sign out</a>');
      if (!me && !top.querySelector('.d2-signin')) top.insertAdjacentHTML('beforeend', '<a class="d2-signout d2-signin" href="/stats">Sign in</a>'); });
    // race nights: a Lobby link in the menu, from midnight on race day until the cooldown room closes
    if (lobbyOpen(lobbyRace())) { top.querySelector('nav')?.insertAdjacentHTML('beforeend', '<a class="d2-lb-nav" href="#lobby"><i></i>Lobby</a>'); top.insertAdjacentHTML('beforeend', '<a class="d2-lb-nav d2-lb-phone" href="#lobby"><i></i>Lobby</a>');
      // an admin can close the room early: then the Lobby link goes (Mark, 16 Dec 2026: "when closed, don't show lobby")
      { const u = lobbyRace(); fetch('/p/lobby-state?week=' + u.season + '-' + u.round, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (j?.room === 'closed') { document.documentElement.classList.add('lb-closed'); top.querySelectorAll('.d2-lb-nav').forEach(a => a.remove()); } }).catch(() => {}); } }
    main.prepend(top);
    const banner = document.createElement('div'); banner.className = 'd2-banner';
    banner.innerHTML = '<img src="assets/brand/banner.jpg" alt="PFRL, Pure F1 Racing League. Race fair. Race clean. Be respectful.">';
    main.prepend(banner);
    const tabs = document.createElement('nav'); tabs.className = 'd2-tabs'; tabs.setAttribute('aria-label', 'Main');
    tabs.innerHTML = TABS.map(([h, l]) => '<a href="' + h + '">' + l + '</a>').join('');
    document.body.append(tabs);
    // staff: the fifth tab is their Admin tab (Mark, 1 Jan 2027)
    if (ONE_SITE) (window.pfrlMe ??= fetch('/auth/me').then(r => r.ok ? r.json() : null).catch(() => null)).then(u => { if (u && (u.commentator || u.steward || u.helmetAdmin)) { const a = tabs.querySelector('a[href="#explore"]'); if (a) a.lastChild.nodeType === 3 ? (a.lastChild.textContent = 'Admin') : (a.textContent = 'Admin'); } });
  }
  function markMenu() {
    const h = location.hash;
    document.querySelectorAll('#hubTop nav a, .d2-tabs a').forEach(a => { const m = MENU.find(x => x[0] === a.getAttribute('href')); if (m && m[2].test(h)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.body.classList.toggle('d2-home', /^(#|#home|#mypaddock)?$/.test(h));
    // a title and description for every page (Mark, 2 Jan 2027: "keyword optimised"): the page's own heading first, then PFRL,
    // so tabs, bookmarks and shared links say what the page is
    setTimeout(() => { const h1 = ([...document.querySelectorAll('main h1')].find(x => x.offsetParent) || document.querySelector('main .archive-hero h2'))?.innerText.replace(/\s+/g, ' ').trim();
      const home = /^(#|#home|#mypaddock)?$/.test(h), base = 'PFRL | Pure F1 Racing League';
      document.title = home || !h1 ? base + ' · F1 sim racing league' : h1 + ' · ' + base;
      const D = { races: 'PFRL race calendar: every round, date and UK start time, with results and race reports.', standings: 'PFRL drivers\' and constructors\' championship standings, all-time records and points.', drivers: 'Every PFRL driver: teams, numbers, results, career stats and helmets.', driver: 'PFRL driver profile: results, career stats, team-mate battle and helmet.', race: 'PFRL race result: qualifying, race classification, awards and race report.', team: 'PFRL team: drivers, points and results.', circuit: 'PFRL circuit: race week, check-in, results and records at this track.' };
      const k = (h.match(/^#([a-z]+)/) || [])[1]; const m = document.querySelector('meta[name=description]');
      // an empty card never shows on its own: say so plainly (Mark, 2 Jan 2027: every page shows what you want to see)
      document.querySelectorAll('main .hub-card').forEach(c => { const head = c.querySelector('.hub-card-head, h2'); if (!head || c.dataset.emptyDone) return; const rest = c.innerText.replace(head.innerText, '').trim(); if (!rest && !c.querySelector('img,canvas,svg,table,input,select,iframe')) { c.dataset.emptyDone = 1; c.insertAdjacentHTML('beforeend', '<p class="muted">Nothing here yet this season.</p>'); } });
      if (m) m.content = D[k] || 'PFRL (Pure F1 Racing League): an F1 sim racing league on Discord, racing on Tuesday evenings. Results, standings, drivers and race reports.'; }, 60);
  }
  const coreRender = render;
  render = function () {
    shell();
    const out = coreRender.apply(this, arguments);
    const section = document.getElementById('content');
    const isHub = !section.querySelector('.archive-hero');
    document.body.classList.toggle('hub-page', !!isHub);
    const notice = section.querySelector('.provisional-notice');
    if (notice) { if (isHub || /^#(explore|records|circuits)$/.test(location.hash)) notice.remove(); else notice.outerHTML = provLine(); }
    // team logo and colour bar before driver names (Mark, 11 Dec): the team in that row's race if there is one, else the driver's team that season
    if (!document.body.classList.contains('d2-home')) {
      const y = Number((location.hash.match(/^#(?:race|races|standings|stakes|progress|rankings|overtaking|teammate|team\/[^/]+|driver\/[^/]+)\/(\d+)/) || [])[1]) || current;
      const teamOf = n => { if (y >= current) { const t = teamIn(n); if (t && t !== 'Reserve') return t; } const r = DB.results.filter(x => x.driver === n && x.season <= y).sort((a, b) => b.season - a.season || b.round - a.round)[0]; return r && normTeam(r.team); }; // this season: the roster team after the draw
      section.querySelectorAll('a[href^="#driver/"]').forEach(a => {
        if (!/^#driver\/[^/]+$/.test(a.getAttribute('href')) || a.style.color || a.closest('tr.res,.d2-who,.d2-tm,.d2-mybar,.d2-champ,.d2-awards,.hub-page-head,.hub-mine,.d2-menu,.hub-actions,.archive-links,.d2-row,.hub-chips,.d2-tiles,.d2-others,.lu-grid')) return;
        const n = decodeURIComponent(a.getAttribute('href').slice(8)).split('/')[0];
        const row = a.closest('tr, li, details');
        const rowTeam = row?.querySelector('a[href^="#team/"]');
        // a race in the same row: the team the driver drove for in that race (Mark, 10 Dec: "derq wasnt in a merc")
        const rm = (row?.querySelector('a[href^="#race/"]')?.getAttribute('href') || '').match(/^#race\/(\d+)\/(\d+)/) || (location.hash.match(/^#race\/(\d+)\/(\d+)/));
        const raceTeam = rm && DB.results.find(x => x.driver === n && x.season === +rm[1] && x.round === +rm[2])?.team;
        if (rowTeam) return; // team shown in the row: nothing to add
        // names stay white with the team logo and colour bar in front, the same as Home (Mark, 11 Dec 2026)
        const t = raceTeam ? normTeam(raceTeam) : teamOf(n);
        const fl = a.previousElementSibling?.classList.contains('d2-flag') ? a.previousElementSibling : null, at = fl || a; // logo, bar, flag, name
        if (t && !at.previousElementSibling?.classList.contains('d2-nt')) at.insertAdjacentHTML('beforebegin', '<span class="d2-nt" title="' + esc(t) + '">' + logo(t) + '<i style="--c:' + colour(t) + '"></i></span>');
      });
    }
    // DNF, DSQ and DNS in red on every page (Mark, 10 Dec)
    if (document.getElementById('d2-mrc')) {
      window.pfrlMyRace();
      // from "Last race" in the My driver bar: open straight at your race card (Mark, 11 Dec 2026)
      let go = false; try { go = sessionStorage.getItem('pfrl.goCard') === '1'; sessionStorage.removeItem('pfrl.goCard'); } catch { }
      if (go) setTimeout(() => document.getElementById('d2-mrc')?.closest('.hub-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
    section.querySelectorAll('.d2-pos, td.pos').forEach(e => { const m = /^([123])$/.exec(e.textContent.trim()); if (m) e.classList.add('p' + m[1]); });
    section.querySelectorAll('td, strong, .d2-pos, .pos, a').forEach(e => { if (!e.children.length && /^(DNF|DSQ|DNS|RET)$/i.test(e.textContent.trim())) e.classList.add('d2-dnf'); });
    // flags beside driver names on every page, like Home
    section.querySelectorAll('a[href^="#driver/"]').forEach(a => { if (!/^#driver\/[^/]+$/.test(a.getAttribute('href')) || a.closest('.hub-chips') || a.children.length || a.previousElementSibling?.classList.contains('d2-flag') || a.closest('.d2-menu,.hub-actions,.archive-links,.hub-page-head,.d2-mine,.hub-mine')) return; const n = decodeURIComponent(a.getAttribute('href').slice(8)).split('/')[0]; const f = flag(n); if (f) a.insertAdjacentHTML('afterbegin', f); });
    markMenu();
    // credit for Brad on every page (Mark, 10 Dec: "make sure Brad is credited everywhere")
    if (!section.querySelector('.d2-footer')) section.insertAdjacentHTML('beforeend', '<footer class="d2-footer"><p>PFRL is an independent fan league, not connected with Formula 1, the FIA, any Formula 1 team or EA Sports. Team names and logos belong to their owners.</p><p><a href="#join">Join PFRL</a> · <a href="#privacy">Privacy</a> · <a href="#rules">Site rules</a> · <a href="#contact">Contact and removals</a></p><p>Built by <b>PFRL Watson</b> and <b>PFRL-Lobster</b> · © PFRL</p></footer>');
    // a Back button on every page except Home (Mark, 10 Dec: "we need this throughout")
    if (!/^#?(home|explore|races(\/\d+)?|standings(\/\d+)?|drivers(\/\d+)?)?$/.test(location.hash) && !section.querySelector('.d2-backbtn')) // no Back on the five main tabs (Mark, 1 Jan 2027) section.insertAdjacentHTML('afterbegin', '<button type="button" class="d2-backbtn" onclick="pfrlBack()">← Back</button>');
    if (/^#standings\/\d+\/(teams|drivers)$/.test(location.hash)) setTimeout(() => document.getElementById('progression')?.scrollIntoView(), 0);
    const pick = section.querySelector('#hubPick');
    pick?.addEventListener('submit', e => { e.preventDefault(); const v = pick.querySelector('select').value; if (!v) return; try { localStorage.setItem(myDriverKey, v); } catch { } render(); });
    section.querySelector('[data-forget]')?.addEventListener('click', () => { try { localStorage.removeItem(myDriverKey); } catch { } render(); });
    return out;
  };
  if (!location.hash || location.hash === '#') history.replaceState(null, '', location.pathname + location.search + '#home');
  render();
})();

// All-time records: tap a column heading to sort by it (Mark, 16 Dec 2026). Numbers high to low, driver A to Z;
// tap again to reverse. The # column renumbers to the new order.
document.addEventListener('click', e => {
  const th = e.target.closest('table.hub-records th'); if (!th) return;
  const table = th.closest('table'), col = [...th.parentNode.children].indexOf(th); if (col < 1) return;
  const body = table.tBodies[0] || table, rows = [...body.querySelectorAll('tr')].filter(r => r.querySelector('td'));
  const num = col !== 1, dir = th.dataset.dir === 'down' ? 'up' : 'down';
  const val = r => { const t = (r.children[col]?.innerText || '').trim(); return num ? parseFloat(t.replace(/,/g, '')) || 0 : t.toLowerCase(); };
  rows.sort((a, b) => { const x = val(a), y = val(b); const c = num ? y - x : String(x).localeCompare(String(y)); return dir === 'down' ? c : -c; });
  rows.forEach((r, i) => { const c = r.children[0]; c.textContent = i + 1; c.classList.remove('p1', 'p2', 'p3'); if (i < 3) c.classList.add('p' + (i + 1)); // gold, silver, bronze follow the new order
    [...r.children].forEach((td, k) => td.classList.toggle('sorted', k === col)); body.appendChild(r); });
  th.parentNode.querySelectorAll('th').forEach(h => { delete h.dataset.dir; h.removeAttribute('aria-sort'); });
  th.parentNode.querySelectorAll('th').forEach(h => h.classList.toggle('sorted', h === th));
  th.dataset.dir = dir; th.setAttribute('aria-sort', dir === 'down' ? (num ? 'descending' : 'ascending') : (num ? 'ascending' : 'descending'));
});

// New version bar (Mark, 1 Jan 2027: drivers kept seeing old pages until they refreshed). Checks when the page comes back into view
// and every 10 minutes; if the site has changed since this page loaded, a bar offers a one-tap refresh. Nothing else changes.
(function () {
  if (!/pfrl\.co\.uk$/.test(location.hostname) && location.hostname !== '127.0.0.1') return;
  let first = null, shown = false;
  const tag = () => fetch('/js/hub.js', { method: 'HEAD', cache: 'no-store' }).then(r => r.ok ? (r.headers.get('etag') || r.headers.get('last-modified')) : null).catch(() => null);
  const check = async () => {
    if (shown || document.hidden) return;
    const t = await tag(); if (!t) return;
    if (first === null) { first = t; return; }
    if (t === first) return;
    shown = true;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'd2-newver'; b.textContent = 'PFRL has been updated · Tap to refresh';
    b.onclick = () => location.reload();
    document.body.append(b);
  };
  check(); setInterval(check, 10 * 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();
