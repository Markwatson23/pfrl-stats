#!/usr/bin/env node
// Confirms the deployed Stats Centre matches the repository and that every article link opens.
// Run after a deploy (GitHub Actions does this automatically): node tools/check-live.mjs [--url https://markwatson23.github.io/pfrl-stats/]
import { loadSite } from './lib.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const base = arg('--url', 'https://markwatson23.github.io/pfrl-stats/');
const local = loadSite();
const problems = [];
const res = await fetch(base + 'index.html?nocache=' + Date.now(), { cache: 'no-store' });
if (!res.ok) problems.push(`Live site returned HTTP ${res.status}.`);
else {
  // Mirror the live site's files into a temp folder so loadSite reads them exactly as it reads the repo.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pfrl-live-'));
  fs.writeFileSync(path.join(dir, 'index.html'), await res.text());
  for (const f of ['data/pfrl-db.js', 'data/drivers.js', 'data/articles.js', 'data/schedule.js', 'js/app.js', 'js/display-names.js', 'js/features.js']) {
    const r = await fetch(base + f + '?nocache=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) { problems.push(`Live ${f} returned HTTP ${r.status}.`); continue; }
    fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), await r.text());
  }
  const live = loadSite(path.join(dir, 'index.html'));
  if (JSON.stringify(live.DB) !== JSON.stringify(local.DB)) problems.push('Live race data differs from this commit (deploy pending or failed).');
  if (JSON.stringify(live.raceArticles) !== JSON.stringify(local.raceArticles)) problems.push('Live article links differ from this commit.');
}
for (const [k, links] of Object.entries(local.raceArticles)) {
  for (const [type, url] of Object.entries(links)) {
    try {
      const r = await fetch(url, { redirect: 'follow' });
      // 429/403 are rate limits or bot blocks (YouTube does this to CI runners), not a broken link.
      if (r.status === 429 || r.status === 403) console.log(`Note: ${k} ${type} not checked (HTTP ${r.status}, rate-limited) ${url}`);
      else if (!r.ok) problems.push(`${k} ${type}: HTTP ${r.status} ${url}`);
    } catch (e) { problems.push(`${k} ${type}: ${e.message} ${url}`); }
  }
}
console.log(problems.length ? problems.join('\n') : 'Live site matches this commit and all article links open.');
process.exit(problems.length ? 1 : 0);
