# 黃貓貓冒險小屋 — beginner deployment guide

## Publish for free
1. Extract the ZIP. Create a public repository named `maplestar-housekeeper` at https://github.com/new (choose main as default branch).
2. Recommended: use GitHub Desktop (https://desktop.github.com/). Clone the repository, copy **all extracted files including the hidden `.github` folder** into it, commit and push. Alternatively use GitHub's Upload files and ensure both workflow files appear under `.github/workflows/` (create them individually with Add file if needed).
3. In repository Settings → Pages → Build and deployment → Source, choose **GitHub Actions**, not Deploy from a branch. In Actions, select Publish companion → Run workflow → main. Wait for green completion. Open the URL in Settings → Pages (typically https://YOURUSERNAME.github.io/maplestar-housekeeper/).
4. In Actions select Update monthly MapleStar events → Run workflow. If successful, Publish companion runs afterwards. Check its logs for unparsed announcements. Scheduled checks run at 09:00 Taiwan time (01:00 UTC), but GitHub may delay them. Public repository schedules may be disabled after 60 days of inactivity.
5. Write the published HTTPS URL to an NFC tag with NFC Tools: Write → Add a record → URL → Write → tap tag. Test on your boyfriend's phone. The tag stores only the URL; no battery required. Do not lock it until tested.

## Local preview
With Python installed, open a terminal in the extracted folder and run `python -m http.server 8000`, then open http://localhost:8000. Do not double-click index.html because browsers can block local JSON fetches.

## Important limitations
The initial events.json is a previously recorded 28 November 2026 snapshot, not live-verified. The updater is a conservative Playwright implementation, not tested against the live MapleStar site. It only accepts explicit full-year date ranges on lines labelled 活動日期/時間/期間; announcements using different formats, images, pagination or inaccessible pages may be missed. It keeps old data rather than guessing; inspect logs and manually edit events.json if necessary. Open-ended events are intentionally excluded from monthly display, as in the approved demo. Ended events overlapping the month remain visible. Countdown uses Taiwan calendar days, not exact closing times. NPC dialogue is randomized locally, not live AI. Quest progress is stored on each browser/device and resets by Taiwan date. No API keys required. Hosting is public; verify you have permission to publish the artwork and are comfortable with the nicknames being public. GitHub Actions and Pages are subject to GitHub's free-tier terms. The existing ChatGPT tracker is not connected to this repository.

## Manual update
Edit events.json using ISO dates YYYY-MM-DD and official URLs. Keep status `snapshot` unless independently verified. Commit and push; Publish companion redeploys. For troubleshooting inspect Actions logs. Official source: https://tw.maplestar.io/news/events
