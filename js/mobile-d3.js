// PFRL mobile, Phase 1 (Mark and ChatGPT, 16 Dec 2026). Phones only (760px wide or less).
// Desktop is never touched: nothing here runs above 760px, and if a window grows past 760px the page reloads so the
// desktop layout is drawn exactly as before. Data, addresses, sign-in and features are unchanged: this only rearranges
// what the page has already drawn (styles in css/mobile-d3.css).
(function () {
  'use strict';
  const MQ = window.matchMedia('(max-width:760px)');
  const content = document.getElementById('content');
  if (!content) return;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const txt = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

  // ---------- bottom bar icons (bundled SVG outlines, 22px) ----------
  const ICON = {
    '#home': '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>',
    '#races': '<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    '#standings': '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4.5M16 6h3a3 3 0 0 1-3 4.5"/><path d="M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z"/>',
    '#drivers': '<path d="M4 15.5a8 8 0 0 1 16 0v1.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4.5 13h8.5a2 2 0 0 0 2-2V8.5"/><path d="M14 16h6"/>',
    '#explore': '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>'
  };
  function tabIcons() {
    document.querySelectorAll('nav.d2-tabs a').forEach(a => {
      if (a.querySelector('svg')) return;
      const d = ICON[a.getAttribute('href')]; if (!d) return;
      a.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>');
    });
  }

  // ---------- Back goes into the page heading row ----------
  function backInHeading() {
    const back = content.querySelector(':scope > .d2-backbtn'), head = content.querySelector('.hub-page-head');
    if (back && head && !head.contains(back)) head.prepend(back);
  }

  // ---------- small helpers ----------
  const teamName = file => {
    const k = (String(file).match(/\/([a-z0-9-]+)\.(png|svg|webp)$/i) || [])[1] || '';
    return { 'red-bull': 'Red Bull', 'racing-bulls': 'Racing Bulls', 'aston-martin': 'Aston Martin', mclaren: 'McLaren' }[k] || k.split('-').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' ');
  };
  function toggleRow(btn, row, html, cols) {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    if (open) { row.nextElementSibling?.classList.contains('m-detail') && row.nextElementSibling.remove(); return; }
    row.insertAdjacentHTML('afterend', '<tr class="m-detail"><td colspan="' + cols + '">' + html + '</td></tr>');
  }
  const moreBtn = label => '<button type="button" class="m-more" aria-expanded="false" aria-label="More about ' + esc(label) + '">▾</button>';

  // ---------- Standings: logo in the row; starts, wins and gaps one tap away ----------
  function standings() {
    content.querySelectorAll('table.hub-standings.full:not([data-m])').forEach(t => {
      t.dataset.m = '1';
      const head = t.tHead?.rows[0]; if (!head) return;
      const names = [...head.cells].map(c => txt(c).toLowerCase());
      const ci = n => names.indexOf(n);
      head.insertAdjacentHTML('beforeend', '<th class="m-th"><span class="m-hidden">More</span></th>');
      const cols = head.cells.length;
      [...t.tBodies[0].rows].forEach(r => {
        const name = txt(r.cells[1]), team = r.cells[ci('team')], gap = r.querySelector('.d2-gapc');
        const td = document.createElement('td'); td.innerHTML = moreBtn(name); r.appendChild(td);
        const teamLabel = team ? txt(team) : '';
        const html = '<div class="m-stats" style="--m-c:' + esc(getComputedStyle(r.querySelector('.d2-teamc i, .d2-res i') || r).getPropertyValue('--c') || '') + '">' +
          (teamLabel ? '<div class="m-team-line">' + (team.querySelector('img') ? team.querySelector('img').outerHTML : '') + esc(teamLabel) + '</div>' : '') +
          (ci('starts') >= 0 ? '<div><b>' + esc(txt(r.cells[ci('starts')])) + '</b><span>Starts</span></div>' : '') +
          (ci('wins') >= 0 ? '<div><b>' + esc(txt(r.cells[ci('wins')])) + '</b><span>Wins</span></div>' : '') +
          (gap ? '<div><b>' + esc(gap.dataset.ahead || txt(gap)) + '</b><span>Gap ahead</span></div><div><b>' + esc(gap.dataset.lead || '') + '</b><span>To leader</span></div>' : '') + '</div>';
        td.firstChild.addEventListener('click', e => { e.stopPropagation(); toggleRow(td.firstChild, r, html, cols); });
      });
    });
  }

  // ---------- Positions gained: team on the second line with the best performance ----------
  function gained() {
    content.querySelectorAll('.d2-row.lr:not([data-m])').forEach(r => {
      r.dataset.m = '1';
      const img = r.querySelector('.d2-lg img'), gap = r.querySelector('.d2-gap');
      if (img && gap) gap.insertAdjacentHTML('afterbegin', '<span class="m-teamname">' + esc(teamName(img.getAttribute('src'))) + '</span> · ');
    });
  }

  // ---------- All-time records: the name gets the room; Sort by picker; details one tap away ----------
  function allTime() {
    content.querySelectorAll('table.hub-records:not([data-m])').forEach(t => {
      const head = t.tHead?.rows[0]; if (!head || head.cells.length < 6) return;
      t.dataset.m = '1'; t.classList.add('m-at');
      const labels = [...head.cells].map(c => txt(c));
      const keep = new Set([0, 1, labels.length - 1]); // #, Driver, the last column (points)
      [...t.rows].forEach(r => [...r.cells].forEach((c, k) => { if (!keep.has(k) && r.parentNode !== t.tFoot) c.classList.add('m-x'); }));
      head.insertAdjacentHTML('beforeend', '<th class="m-th"><span class="m-hidden">More</span></th>');
      const cols = head.cells.length;
      const addButtons = () => [...t.tBodies[0].rows].filter(r => !r.classList.contains('m-detail') && !r.querySelector('.m-more')).forEach(r => {
        const td = document.createElement('td'); td.innerHTML = moreBtn(txt(r.cells[1])); r.appendChild(td);
        td.firstChild.addEventListener('click', e => {
          e.stopPropagation();
          const html = '<div class="m-stats">' + labels.map((l, k) => keep.has(k) ? '' : '<div><b>' + esc(txt(r.cells[k])) + '</b><span>' + esc(l) + '</span></div>').join('') + '</div>';
          toggleRow(td.firstChild, r, html, cols);
        });
      });
      addButtons();
      // Sort by: every statistic, high to low or low to high (the same sort as tapping a heading on desktop)
      const opts = labels.map((l, k) => k === 0 ? '' : '<option value="' + k + '">' + esc(l) + '</option>').join('');
      t.closest('.hub-tablewrap, .hub-card, div')?.insertAdjacentHTML('beforebegin',
        '<div class="m-sort"><label for="mSortCol">Sort by</label><select id="mSortCol">' + opts + '</select>' +
        '<select id="mSortDir" aria-label="Order"><option value="down">High to low</option><option value="up">Low to high</option></select></div>');
      const col = document.getElementById('mSortCol'), dir = document.getElementById('mSortDir');
      const cur = [...head.cells].findIndex(c => c.classList.contains('sorted'));
      col.value = String(cur > 0 ? cur : labels.length - 1);
      const sync = () => { const c = +col.value; dir.options[0].textContent = c === 1 ? 'A to Z' : 'High to low'; dir.options[1].textContent = c === 1 ? 'Z to A' : 'Low to high'; };
      const apply = () => {
        sync();
        t.querySelectorAll('tr.m-detail').forEach(x => x.remove());
        t.querySelectorAll('.m-more').forEach(b => b.setAttribute('aria-expanded', 'false'));
        const th = head.cells[+col.value]; if (!th) return;
        th.dataset.dir = dir.value === 'down' ? 'up' : 'down'; // the desktop sort flips this, so set the opposite first
        th.click();
      };
      sync(); col.addEventListener('change', apply); dir.addEventListener('change', apply);
    });
  }

  // ---------- Every circuit: one card per circuit, details open on tap ----------
  function circuits() {
    content.querySelectorAll('table:not([data-m])').forEach(t => {
      const labels = [...(t.tHead?.rows[0]?.cells || [])].map(c => txt(c).toLowerCase());
      if (labels[0] !== 'circuit' || !labels.includes('last held')) return;
      t.dataset.m = '1';
      const at = n => labels.indexOf(n);
      const cards = [...t.tBodies[0].rows].map(r => {
        const c = k => (k >= 0 && r.cells[k]) ? r.cells[k].innerHTML : '';
        const name = r.cells[0].innerHTML, link = r.cells[0].querySelector('a')?.getAttribute('href') || '';
        const races = at('races') >= 0 ? txt(r.cells[at('races')]) : '';
        return '<details class="m-card"><summary><span><span class="m-title">' + name + '</span><span class="m-sub">' +
          (races ? esc(races) + ' race' + (races === '1' ? '' : 's') + ' · ' : '') + 'Last held ' + c(at('last held')).replace(/<[^>]+>/g, '') + '</span></span></summary><dl>' +
          [['winners here', 'Winners here'], ['best pole time', 'Best pole time'], ['fastest lap', 'Fastest lap']].map(([k, l]) => at(k) >= 0 && txt(r.cells[at(k)]) ? '<div><dt>' + l + '</dt><dd>' + c(at(k)) + '</dd></div>' : '').join('') +
          (link ? '<div><a class="m-link" href="' + esc(link) + '">Circuit history →</a></div>' : '') + '</dl></details>';
      }).join('');
      const wrap = t.closest('.hub-tablewrap') || t;
      wrap.classList.add('m-hidden');
      wrap.insertAdjacentHTML('afterend', '<div class="m-cards">' + cards + '</div>');
    });
  }

  // ---------- Penalty points: the penalty straight under each offence ----------
  function penalties() {
    content.querySelectorAll('table.d2-pp:not([data-m])').forEach(t => {
      t.dataset.m = '1';
      const cards = [...t.tBodies[0].rows].map(r => '<div class="m-card m-pp"><div class="m-card-top"><span class="m-code">' + esc(txt(r.cells[0])) + '</span>' +
        '<span class="m-off">' + esc(txt(r.cells[1])) + '</span><span class="m-pen">' + esc(txt(r.cells[2])) + '</span></div></div>').join('');
      const wrap = t.closest('.hub-tablewrap') || t;
      wrap.classList.add('m-hidden');
      wrap.insertAdjacentHTML('afterend', '<div class="m-cards">' + cards + '</div>');
    });
  }

  // ---------- Compare: driver name and team on separate lines ----------
  function compare() {
    const heads = [...content.querySelectorAll('th.d2-grp-h')];
    heads.forEach(th => th.querySelector('small:not(.m-namebreak)')?.classList.add('m-namebreak'));
    if (!heads.length) return;
    // the phone stat cards (mobile.js) label each value with the heading's text, which runs name and team together
    const map = new Map(heads.map(th => [txt(th).replace(/\s+/g, ''), th]));
    content.querySelectorAll('.mobile-data-card dt:not([data-m])').forEach(dt => {
      const th = map.get(txt(dt).replace(/\s+/g, '')); if (!th) return;
      dt.dataset.m = '1';
      const name = txt(th.querySelector('a')), team = txt(th.querySelector('small'));
      dt.innerHTML = '<span class="m-cmp-name" style="--c:' + esc(th.style.getPropertyValue('--c')) + '">' + esc(name) + '</span>' + (team ? '<span class="m-cmp-team">' + esc(team) + '</span>' : '');
    });
  }

  function enhance() {
    if (!MQ.matches) return;
    tabIcons(); backInHeading(); standings(); gained(); allTime(); circuits(); penalties(); compare();
  }
  let queued = false;
  const later = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; enhance(); }, 0); /* not requestAnimationFrame: that waits while a tab is in the background */ };
  new MutationObserver(later).observe(content, { childList: true, subtree: true });
  window.addEventListener('hashchange', later);
  // a window that grows past 760px goes back to the untouched desktop page
  const onChange = e => { if (!e.matches && document.querySelector('[data-m], nav.d2-tabs svg, .m-cards, .m-sort')) location.reload(); else later(); };
  if (MQ.addEventListener) MQ.addEventListener('change', onChange); else if (MQ.addListener) MQ.addListener(onChange);
  later();
})();
