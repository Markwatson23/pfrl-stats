# PFRL race week

Results are entered **once**, in `data/pfrl-db.js` (one race or result per line). Article links live in `data/articles.js`, the calendar in `data/schedule.js` and driver names in `data/drivers.js`. Everything else (the standings, fact sheet, correction list and checks) is generated from that data. Nobody retypes a result into an article or a graphic.

## Who does what

| When | Mark | Claude (Stats Centre and checks); ChatGPT (Notion, articles, interviews, graphics) |
| --- | --- | --- |
| Race night | Post the qualifying, race-results and official standings screenshots. Say which awards were the community DOTD and which the game DOTD. | Enter the round in `data/pfrl-db.js` on a branch, marked `provisional: true`. Use names from `data/drivers.js`, and add new drivers there first. |
| | | Run `node tools/validate.mjs` and fix everything until it reports 0 errors. Report any warnings to Mark in one message. |
| Next day | Approve the branch (one merge). Paste interview replies into the chat. | Claude runs `node tools/factsheet.mjs --round <last>` for the review and `--round <next>` for the preview, and saves the result to the PRFL project. ChatGPT writes the articles **only** from the fact sheet and the interview replies. |
| Before publishing | Edit for tone. | Claude fact-checks every number, name and status label in the draft and graphics, and returns a list of fixes. After a merge, Claude runs `node tools/check-live.mjs`. |
| Result confirmed | Say "R<n> is final" and list any stewarding changes. | Set `provisional: false, final: true`, then run `node tools/diff-results.mjs --from <provisional commit>`. Every line it prints is a published figure that needs correcting. ChatGPT corrects those articles and graphics for Mark to approve. |

## Commands

```
node tools/format-db.mjs             # tidy data/pfrl-db.js after editing
node tools/validate.mjs              # 0 errors required before merging
node tools/factsheet.mjs             # fact sheet for the next race  -> factsheets/
node tools/factsheet.mjs --round 10  # fact sheet as of a past round (for reviews)
node tools/diff-results.mjs --from <git ref>   # what changed (provisional -> final)
node tools/check-live.mjs            # deployed site = this commit, article links open
node tools/data-gaps.mjs > reports/data-gaps.md   # what is missing, race by race
node tools/freeze-season.mjs --season 12          # once, after the final round is confirmed
```

GitHub Actions runs the validator and the fact sheet on every push. After a push to `main`, it checks the live site and publishes the fact sheet as a downloadable artefact.

## Rules the tools enforce

- Points must match the 26–1 scale for P1–P15. Any exception needs `pointsOverrideReason` (or an administrator-confirmation note).
- Every driver and every award name must exist in `data/drivers.js`. Aliases such as WOO13Y, DeanSherman7 and Lukas9207 are rejected in result rows, with the correct name suggested.
- Each race summary (entries, finishers, DNFs, DSQs, winner and pole) must agree with its result rows.
- Each circuit has one name (for example, `albert-park` = Melbourne).
- The next round must be in `upcomingRaces`.
- Recalculated totals must match the transcribed official standings.
- Frozen seasons (`data/seasons/S<n>.json`) cannot change. Seasons 10 and 11 are frozen as currently recorded. Freeze Season 12 once Baku is confirmed.

## Testing a site change

`python3 tools/site-regression.py <old-url> <new-url>` crawls every page of both versions in a headless browser. It reports any page whose content differs, and any script errors. When the data moved to `data/pfrl-db.js`, 170 pages were identical with no errors, offline mode still worked and the mobile view was unchanged.
