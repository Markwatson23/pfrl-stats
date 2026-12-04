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
  const tmp = path.join(os.tmpdir(), 'pfrl-live-index.html');
  fs.writeFileSync(tmp, await res.text());
  const live = loadSite(tmp);
  if (JSON.stringify(live.DB) !== JSON.stringify(local.DB)) problems.push('Live race data differs from this commit (deploy pending or failed).');
  if (JSON.stringify(live.raceArticles) !== JSON.stringify(local.raceArticles)) problems.push('Live article links differ from this commit.');
}
for (const [k, links] of Object.entries(local.raceArticles)) {
  for (const [type, url] of Object.entries(links)) {
    try {
      const r = await fetch(url, { redirect: 'follow' });
      if (!r.ok) problems.push(`${k} ${type}: HTTP ${r.status} ${url}`);
    } catch (e) { problems.push(`${k} ${type}: ${e.message} ${url}`); }
  }
}
console.log(problems.length ? problems.join('\n') : 'Live site matches this commit and all article links open.');
process.exit(problems.length ? 1 : 0);
