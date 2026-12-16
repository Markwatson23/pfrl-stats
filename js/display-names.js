// Race names: by country (Grand Prix) name since 16 Dec 2026 (was city or circuit names from 7 Dec).
// The stored data keeps its original name; this renames it once, before any page is drawn.
(function () {
  // every track by its city or circuit, the same names as the Season 13 team draw (Mark, 11 Dec 2026)
  // country (Grand Prix) names (Mark and Col, 16 Dec 2026: "yes country names please"); the US and Spain have more than
  // one race, so those keep their city: Miami, Las Vegas, United States (Austin), Barcelona, Madrid
  const RENAME = { Shanghai: 'China', Suzuka: 'Japan', Interlagos: 'Brazil', Lusail: 'Qatar', 'Mexico City': 'Mexico', Hungaroring: 'Hungary', 'Red Bull Ring': 'Austria', Zandvoort: 'Netherlands', 'Yas Marina': 'Abu Dhabi', Madring: 'Madrid', Melbourne: 'Australia', Monza: 'Italy', Silverstone: 'Great Britain', 'Spa-Francorchamps': 'Belgium', Spa: 'Belgium', Baku: 'Azerbaijan', Austin: 'United States', Jeddah: 'Saudi Arabia', Montreal: 'Canada' };
  const fix = list => (list || []).forEach(x => { if (x && RENAME[x.event]) x.event = RENAME[x.event]; });
  if (typeof DB !== 'undefined') { fix(DB.races); fix(DB.results); }
  if (typeof upcomingRaces !== 'undefined') fix(upcomingRaces);
  if (typeof LIVE_RESULTS !== 'undefined') fix(LIVE_RESULTS);
  const ev = typeof DRIVERS !== 'undefined' && DRIVERS.events;
  if (ev) for (const [from, to] of Object.entries(RENAME)) if (ev[from] && !ev[to]) ev[to] = ev[from];
  window.PFRL_EVENT_RENAME = RENAME;
})();
// Shows each driver under their agreed display name (data/drivers.js), e.g. "Wooley" -> "WOO13Y".
// Race data, links and filters keep the stored name; only visible text changes.
(function () {
  const reg = (typeof DRIVERS !== 'undefined' && DRIVERS.drivers) || {};
  const pairs = Object.entries(reg).filter(([key, d]) => d.display && d.display !== key)
    .sort((a, b) => b[0].length - a[0].length);
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  window.displayName = name => (reg[name] && reg[name].display) || name;
  if (!pairs.length) return;
  const re = new RegExp('(^|[^\\w-])(' + pairs.map(([k]) => escRe(k)).join('|') + ')(?![\\w-])', 'g');
  const map = Object.fromEntries(pairs.map(([k, d]) => [k, d.display]));
  const fix = node => {
    if (node.nodeType === 3) {
      const t = node.nodeValue;
      if (t && re.test(t)) { re.lastIndex = 0; node.nodeValue = t.replace(re, (m, pre, name) => pre + map[name]); }
      re.lastIndex = 0;
      return;
    }
    if (node.nodeType !== 1 || node.nodeName === 'SCRIPT' || node.nodeName === 'STYLE') return;
    for (const child of node.childNodes) fix(child);
  };
  const start = () => {
    fix(document.body);
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'characterData') fix(m.target);
        else m.addedNodes.forEach(fix);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
