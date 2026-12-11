// Merges race results entered on the site (data/live-results.js) into the race data before the pages are built.
// A round saved on the site replaces the same round in data/pfrl-db.js. (Mark, 10 Dec 2026; based on Brad's Racing Director)
(function () {
  if (typeof LIVE_RESULTS === 'undefined' || !Array.isArray(LIVE_RESULTS) || typeof DB === 'undefined') return;
  for (const round of LIVE_RESULTS) {
    const race = round && round.race, rows = round && round.results;
    if (!race || !Number.isInteger(race.season) || !Number.isInteger(race.round) || !Array.isArray(rows) || !rows.length) continue;
    const same = r => r.season === race.season && r.round === race.round;
    DB.races = DB.races.filter(r => !same(r)).concat([race]);
    DB.results = DB.results.filter(r => !same(r)).concat(rows);
  }
  DB.races.sort((a, b) => a.season - b.season || a.round - b.round);
})();
