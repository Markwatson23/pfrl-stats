#!/usr/bin/env node
// Rewrites data/pfrl-db.js in the standard layout: one race or result per line, so every
// data change shows up as a small, readable diff. Run after editing: node tools/format-db.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadSite } from './lib.mjs';

export function formatDB(DB) {
  const line = x => '    ' + JSON.stringify(x);
  const parts = [
    '  "races": [\n' + DB.races.map(line).join(',\n') + '\n  ]',
    '  "results": [\n' + DB.results.map(line).join(',\n') + '\n  ]',
  ];
  for (const [k, v] of Object.entries(DB)) if (k !== 'races' && k !== 'results') parts.push('  ' + JSON.stringify(k) + ': ' + JSON.stringify(v, null, 2).replace(/\n/g, '\n  '));
  return '// PFRL Stats Centre race data. This is the only place results are entered.\n'
    + '// Edit, then run: node tools/format-db.mjs && node tools/validate.mjs\n'
    + 'const DB = {\n' + parts.join(',\n') + '\n};\n';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { DB } = loadSite();
  const file = path.join(ROOT, 'data', 'pfrl-db.js');
  fs.writeFileSync(file, formatDB(DB));
  console.log('Wrote data/pfrl-db.js (' + DB.races.length + ' races, ' + DB.results.length + ' results)');
}
