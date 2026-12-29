# 🍁 MapleStar Housekeeper — Valentine's Edition

**黃貓貓冒險小屋 · MAPLESTAR · 羅貓貓專屬**

A personal MapleStar adventure companion built for Max, combining an interactive virtual cat, daily and weekly quest checklists, and an event-reward dashboard.

**Valentine's Day · 14 February 2027**

[Open MapleStar Housekeeper](https://loyukling.github.io/maplestar-housekeeper/) · [官方楓星網站](https://maplestar.io/zh-tw)

> 願每一次冒險都有好運相伴，每一張加倍券都不再錯過。  
> Love, 黃貓貓

## Features

### 🐱 Virtual companion

- 黃貓貓 is a companion with an independent, gentle daily rhythm—not a pet that waits for chores. Max can visit or interact whenever convenient; there are no attendance streaks, care deadlines or guilt-based prompts.
- **Autonomous life:** after 30 minutes without page activity, 黃貓貓 independently chooses to sleep or explore the forest. While the page remains open and quiet, it may also briefly play, relax or explore. Returning activity brings it home with a gentle greeting.
- **Live Banqiao weather:** the cottage fetches current conditions and today's forecast for Banqiao, New Taipei City (25.0097, 121.4591) from the Open-Meteo Forecast API. Today's forecast condition (sunny, cloudy, fog, drizzle, rain, storm or cold) sets the scene, while current conditions drive live rain/storm effects; current temperature, today's high/low and precipitation probability are displayed. The data refreshes every 30 minutes and when the page becomes visible; the last successful result is cached locally for offline/API-failure fallback. No API key or personal location is used. Weather attribution: [Open-Meteo](https://open-meteo.com/).
- **Natural interactions:** click the cat for a head pat, or choose feeding, free play, bathing, resting, hugs and a slightly bashful belly rub. When Max returns, 黃貓貓 notices, looks up and comes over affectionately. Play is always available and does not consume care values.
- **Gentle dialogue:** occasional ambient observations replace repeated requests for attention. The companion does not ask Max to return, express distress about absence or send notifications.
- **Local companion memory:** the browser remembers the first meeting date, celebrates its anniversary, tracks interaction preferences and keeps up to eight recent interaction moments. The interface shows shared days, the most frequent interaction and a short memory recap. This data stays in browser local storage and is not sent to a server.
- **No-penalty care:** HP, MP, happiness and hygiene do not decay with elapsed or offline time. The 48-hour feeding reminder has been removed. Missing a day, week or longer never causes illness, loss of affection, XP deductions or regression.
- **Companionship Without Obligation:** this is the product's permanent design contract:
  1. **No Obligation:** every interaction is optional; no daily pet-care task, login streak or attendance reward.
  2. **No Punishment:** absence never causes decay, illness, lost affection, lost XP or regression.
  3. **Autonomous Life:** 黃貓貓 continues to sleep, play, relax and explore without user input.
  4. **Gentle Recognition:** it recognises a return with a warm reaction, but never monitors detailed activity or pressures Max to return.
  5. **Emotional Safety:** no guilt-based dialogue, distress messages, urgency prompts or absence notifications.
- Future features and code reviews must preserve all five principles.
- Four optional care indicators (fullness/HP, energy/MP, happiness and hygiene) remain for continuity with existing saves; they are not deadlines and do not deteriorate while Max is away.
- Experience, permanent growth stages, Bond Level and companionship days remain browser-local. Existing care history and saved values are preserved.
- Care values are for the virtual companion only, not live game character statistics.

### 🗡️ Adventure quests
| Daily activities | Weekly activities |
| --- | --- |
| 完成每日活動任務 | 領取周王獎勵 |
| 領取活動獎勵 | 記得分寶 |
| 記得喝水 | 完成一條龍 |

Daily tasks reset every day at **08:00** and weekly tasks reset on **Thursday at 08:00** (Asia/Taipei, UTC+8). Progress is saved on the current browser/device.

### 🎁 Event reward tracker
Six tracked reward categories:

| Reward | Unit |
| --- | --- |
| 1.5× EXP coupon · 15 minutes | Coupons |
| 1.5× EXP coupon · 30 minutes | Coupons |
| 2× EXP coupon · 15 minutes | Coupons |
| 2× EXP coupon · 30 minutes | Coupons |
| Growth potion (暴風成長秘藥) | Items |
| 30% drop-rate coupon (掉落率 30% 券) | Coupons |

- Select a calendar month and view known reward quantities and total classified EXP-boost duration.
- View event-specific reward quantities, eligibility, dates, exchange limits and official source links.
- Monthly totals count explicitly dated rewards; cross-month, conditional and weekly exchange rewards are shown separately rather than double-counted.
- Unknown quantities and unclassified coupon durations are not silently treated as known zeroes.
- Only current events appear in the reward-detail cards and announcement board. Ended events are hidden automatically, while historical records remain available for monthly calculations.
- Official event cards without an announced end date remain visible while listed by the official site.

### 🎨 Responsive dashboard
- Full-width forest banner.
- On larger screens, the interactive pet and the quest/reward summary form two equal-height columns.
- Full-width, multi-column event-detail cards and announcement board below.
- On smaller screens, panels adapt to the available width.

## Architecture

```mermaid
flowchart TD
    A[MapleStar official event listing] --> B[Scheduled GitHub Actions updater]
    B --> C[events.json]
    D[Official update reward tables] --> E[Reviewed structured reward records]
    E --> C
    F[Forwarded Discord announcements and GM Diary] --> G[Read-only Discord bot]
    G --> H[Cloudflare Worker API]
    C --> I[GitHub Pages dashboard]
    H --> I
    I --> J[Browser-local pet and quest state]
```

| Component | Implementation |
| --- | --- |
| Frontend | HTML, CSS and vanilla JavaScript |
| Hosting and deployment | GitHub Pages and GitHub Actions |
| Official event catalog | `events.json` |
| Official listing updater | `update_events.py` (Python standard library) |
| Discord integration | Read-only announcement ingestion via a separately deployed Cloudflare Worker |
| Browser persistence | Local storage for pet and checklist state |
| Timezone | Asia/Taipei (UTC+8) |

No paid API is required. GitHub Actions, GitHub Pages, Cloudflare Workers and Discord are subject to their respective free-tier limits and service terms.

## Data sources and accuracy

- [Official event listing](https://www.tw.maplestar.io/zh-tw/news/events)
- [Official 17 December update and reward tables](https://maplestar.io/zh-tw/update-1217)
- Forwarded announcement and GM Diary channels in Discord.

The public event listing updater refreshes event metadata, preserves reviewed rewards and detects other update-page links that may need review. The frontend reads the event catalog and the Worker summary/event endpoints, refreshes its monthly view every 15 minutes while visible and supports manual refresh.

**Important:** Full reward-table interpretation for arbitrary new announcements or image-only rewards is not yet fully automatic. The official reward snapshot has been reviewed for the 17 December 2026 update; new formats and reward changes need verification. Discord reward candidates are displayed separately and are not blindly added to official monthly totals. Actual eligibility, completion, exchange frequency and claim dates determine what an individual player receives.

## Run locally

```bash
git clone https://github.com/loyukling/maplestar-housekeeper.git
cd maplestar-housekeeper
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Use a local HTTP server rather than opening `index.html` directly, because the dashboard fetches JSON data.

## Deployment and maintenance

1. Fork or clone this repository.
2. In **Settings → Pages → Build and deployment**, select **GitHub Actions**.
3. In Actions, run **Publish companion**, or push changes to the configured main branch.
4. Use the scheduled official-event update workflow or run it manually to refresh the catalog.
5. Review the Actions logs after changes. The official listing may occasionally change layout or become unavailable.

To maintain reviewed rewards, edit `events.json` using ISO dates (`YYYY-MM-DD`), unique event IDs, official URLs, explicit quantities, claim conditions and month allocations only when supported by the official announcement. Preserve past records for historical statistics.

The deployed Cloudflare Worker is a separate service. A local frontend preview can use the existing public read endpoints; setting up a separate Discord integration requires your own Worker, read-only bot permissions and securely stored credentials.

## Privacy and security

- No Discord bot token, Cloudflare credential or private key belongs in this public repository or frontend code.
- Discord access is intended for read-only announcement collection; do not grant administrator permissions or use a personal Discord account token.
- The browser-local pet and checklist state are not synchronized across devices or tied to a real MapleStar account.
- This public site stores no game login credentials and does not automate gameplay or claim rewards.
- The optional NFC tag only needs the public HTTPS URL. Test it on the target phone before locking the tag.

## Project structure

```text
maplestar-housekeeper/
├── index.html          # Dashboard layout and reward display
├── style.css           # Theme, pet design and responsive styling
├── script.js           # Pet, quests and active announcement board
├── events.json         # Official event catalog and reviewed rewards
├── update_events.py    # Public event listing refresh
├── assets/             # Images and visual assets
└── .github/workflows/  # Scheduled updates and Pages deployment
```

## Development status

| Area | Status |
| --- | --- |
| GitHub Pages deployment | Operational |
| Cloudflare Worker / Discord integration | Connected; depends on available announcement content |
| Official event catalog and current-event filtering | Implemented |
| Reviewed six-category reward dashboard | Implemented |
| Virtual pet and local quest tracking | Implemented |
| Companion autonomy, ambient scenes and no-penalty care | Implemented |
| Local companion memory and scrapbook recap | Implemented |
| Responsive Valentine's Edition interface | Implemented |
| Automatic parsing of all new reward-table formats and images | In progress |

**Last documentation update:** 29 December 2026

## Disclaimer

This is an independent personal fan project, not an official MapleStar or Nexon service. Official announcements take precedence over the dashboard. Game-related names and assets belong to their respective rights holders; publish or redistribute artwork only with appropriate permission.
