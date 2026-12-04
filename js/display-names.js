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
