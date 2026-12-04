# pfrl-stats
PFRL Statistics Dashboard

## Weekly Stats Centre update

- Check the PFRL Article Library for published previews and reviews for the latest completed and upcoming rounds.
- Maintain the public URLs in `data/articles.js` (`raceArticles`). For a preview-only round, add its display name to `articleRaceNames` in the same file.
- Verify the relevant race page shows every available preview and review, including rounds without results.
- Check that Home and Race Centre show the latest preview and latest review. These links are generated from `raceArticles`.
- Confirm each public article opens without signing in and verify the deployed site.
- Verify that article-only updates leave race results, points adjustments and championship data unchanged.

## Race-week tools

Results are entered once in `data/pfrl-db.js` (`index.html` loads it). Before merging, run `node tools/validate.mjs` (it must report 0 errors). Then run `node tools/factsheet.mjs` to build the verified fact sheet that every article uses. See `docs/RACE-WEEK.md` for the workflow and `docs/EDITORIAL-GUIDE.md` for the article format.
