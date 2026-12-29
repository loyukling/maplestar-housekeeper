# 🍁 MapleStar Housekeeper — Valentine's Edition

**黃貓貓冒險小屋 · MAPLESTAR · 羅貓貓專屬**

A personal MapleStar adventure companion built for Max, combining an interactive virtual cat, daily and weekly quest checklists, and an event-reward dashboard.

**Valentine's Day · 14 February 2027**

[Open MapleStar Housekeeper](https://loyukling.github.io/maplestar-housekeeper/) · [官方楓星網站](https://maplestar.io/zh-tw)

> 願每一次冒險都有好運相伴，每一張加倍券都不再錯過。  
> Love, 黃貓貓

## Features

### 🐱 Virtual companion
- 黃貓貓 has a sweet, affectionate, clingy personality: loves撒嬌, staying close to 羅貓貓, and frequently asking for摸摸 and hugs.
- After 30 minutes without page activity, 黃貓貓 autonomously chooses to nap in the cottage or go exploring in the forest. Returning to the page or interacting wakes 黃貓貓 / brings it home; the idle state is session-local and does not alter care stats.\n- When the player is idle but before the 30-minute autonomous transition, 黃貓貓 occasionally asks for attention with rotating affectionate dialogue; prompts pause while the player is interacting.
- Dedicated **摸摸** and **抱抱** interactions have distinct affectionate responses; 抱抱 raises happiness and plays the cuddle animation.
- Feeding, play, bathing and resting each use warm, clingy responses that reinforce 黃貓貓's attachment to 羅貓貓.
- If 黃貓貓 has not been fed for **48 hours**, it asks 羅貓貓 to go drink 茶姬 together. The reminder appears once per overdue feeding period and resets after a successful feed. Existing browser saves without a feeding timestamp begin their 48-hour countdown when this version is first loaded.
- Four care indicators: fullness (HP), energy (MP), happiness and hygiene.
- Experience, levels and companionship days are stored locally in the browser.
- Permanent growth stages unlock at 0, 20, 60, 120 and 240 total care interactions. Every feed, play, pat, clean, rest and hug interaction counts, including attempts made when a care meter is already full or an action cannot be completed; XP remains a separate reward and is granted only for effective care actions. Existing saved care history is preserved: older saves initialize the cumulative counter from their recorded XP (5 XP per effective action), while newer saves retain the independent lifetime care counter. Each stage changes the cat's bow colour, and growth never regresses with inactivity. After reaching Starlight Companion at 240 care interactions, an independent, unbounded Bond Level track unlocks at milestones 240, 360, 500, 700, 1,000, 1,200, 1,500, 2,000 and 3,000; from 3,000 onward, each additional 1,000 care interactions grants another Bond Level. Bond progress uses the same lifetime care counter, does not reset it, and remains separate from XP and permanent evolution. The interface shows both permanent evolution completion and current Bond Level progress.
- Care values are for the virtual companion only, not live game character statistics.

### 🗡️ Adventure quests
| Daily activities | Weekly activities |
| --- | --- |
| 陪伴黃貓貓 | 攻略周王 |
| 完成每日活動任務 | 領取周王獎勵 |
| 領取活動獎勵 | 記得分寶 |
| 記得喝水 | 完成一條龍 |
| Rotating affectionate task for 黃貓貓 | |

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
| Responsive Valentine's Edition interface | Implemented |
| Automatic parsing of all new reward-table formats and images | In progress |

**Last documentation update:** 29 December 2026

## Disclaimer

This is an independent personal fan project, not an official MapleStar or Nexon service. Official announcements take precedence over the dashboard. Game-related names and assets belong to their respective rights holders; publish or redistribute artwork only with appropriate permission.
