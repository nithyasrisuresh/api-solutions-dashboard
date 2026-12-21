# API Solutions Dashboard

An advertiser campaign analytics dashboard that ingests campaign performance data, turns it into clear KPIs, detects problems automatically with rule-based anomaly detection, and suggests the next action — the kind of tool a solutions engineer builds for advertisers and internal sales teams.

> **Demo data disclaimer:** All advertisers, campaigns and numbers in this project are fictional, seeded demo data in INR. This app is **not connected to Google Ads** (or any ads platform), contains no real client data, and makes no claim of real-world campaign results. The "API sync" is a simulation of an ingestion run; CSV import is real and validated.

## Screenshots

<!-- TODO: add screenshots after deploying. Suggested shots:
     1. Overview with KPI cards and spend-vs-revenue trend
     2. Alert centre showing the conversion-tracking-drop alert
     3. Campaign explorer with a campaign drill-down open
     Save them under docs/screenshots/ and reference them here. -->

_Screenshots to be added after deployment._

## Features

- **Deterministic seeded dataset** — 12 fictional campaigns across Search, Video, Display, Shopping and App; 90 days; 1,080 daily records. A fixed-seed PRNG means every clone generates exactly the same data, so tests and demos are reproducible.
- **Overview** — 8 KPI cards (spend, impressions, clicks, CTR, CPC, conversions, CPA, ROAS) with period comparison, a spend-vs-revenue trend chart, channel breakdown, and top/bottom campaigns by ROAS.
- **Campaign explorer** — search, filter by channel/status, sort by spend/CTR/CPA/ROAS/conversions, per-campaign drill-down with trend chart and notes, and CSV export of the filtered view.
- **Rule-based anomaly detection** — each campaign is compared against its own 28-day baseline using the most recent 7 days. Five rules: CTR drop, CPA spike, CPC spike, conversion-tracking drop, and budget-pacing overspend. Every alert shows observed vs expected, likely cause, and a suggested action. Acknowledge/resolve state and notes persist in `localStorage`.
- **Simulated API sync** — "Sync now" simulates an ingestion run and records it in a sync log (timestamp, records processed, status, duration).
- **Validated CSV import** — line-level validation with specific error messages (unknown campaign, bad date, negative values, clicks > impressions, conversions > clicks). Valid rows import even when other rows fail.
- **About / Architecture page** — data-flow diagram, data dictionary, anomaly rules, and a 60-second demo script.
- **Tested** — unit tests cover metric calculations, anomaly detection (including that each planted anomaly is detected), seed-data consistency, and CSV validation.

## Architecture

```mermaid
flowchart LR
    A[Ads reporting API<br/>simulated] --> C[Ingestion & validation]
    B[CSV upload] --> C
    C --> D[(Daily metrics store<br/>seeded data + localStorage)]
    D --> E[Analytics layer<br/>derived metrics + anomaly rules]
    E --> F[Dashboard<br/>KPIs · explorer · alerts · notes]
```

In this demo the store is seeded data plus `localStorage` for imported rows, alert states, notes and sync logs. In production the same boundaries map to a scheduled API pull, a validation/upsert job, a Postgres `daily_metrics` table, an analytics API, and this frontend. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the production mapping and design decisions.

## Tech stack

- React 19 + TypeScript + Vite
- Vitest for unit tests
- No chart library — the trend chart is a small, accessible inline SVG component
- No backend required to run the demo

## Run it locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev      # start the dev server (Vite prints the local URL)
npm test         # run unit tests
npm run build    # type-check and build for production into dist/
npm run preview  # preview the production build
```

The demo works immediately on first open — no sign-in, no API keys, no setup. Use **Sync & Import → Reset demo data** to restore the seeded dataset.

## Project structure

```
src/
  App.tsx                  # App shell, tab navigation, shared state
  main.tsx                 # Entry point
  styles.css               # All styling (responsive, accessible focus states)
  components/
    KpiCards.tsx           # KPI cards with period comparison
    TrendChart.tsx         # SVG spend-vs-revenue chart
    CampaignExplorer.tsx   # Search/filter/sort/export + campaign detail + notes
    AlertsPanel.tsx        # Anomaly alerts, acknowledge/resolve, notes
    SyncPanel.tsx          # Simulated API sync, CSV import, demo reset
    About.tsx              # Architecture, data dictionary, rules, demo script
  lib/
    types.ts               # Typed data models
    seed.ts                # Deterministic demo dataset + planted anomalies
    metrics.ts             # Aggregation, derived metrics, INR formatting
    anomalies.ts           # Rule-based anomaly detection
    csv.ts                 # CSV parsing, validation, export
    storage.ts             # Typed localStorage wrapper
    *.test.ts              # Unit tests (metrics, anomalies, CSV, seed)
docs/
  ARCHITECTURE.md          # Production mapping and design decisions
```

## Anomaly rules

Each rule compares the most recent 7 days with the campaign's own previous 28-day baseline:

| Rule | Fires when | Typical cause |
| --- | --- | --- |
| CTR drop | CTR ≥ 40% below baseline | Ad fatigue, relevance loss, placement change |
| CPA spike | Cost per conversion ≥ 60% above baseline | Conversion-rate fall and/or auction cost rise |
| CPC spike | Cost per click ≥ 50% above baseline | Auction competition, bid/budget change |
| Conversion-tracking drop | Conversion rate ≥ 70% below baseline while clicks hold up | Broken tag/SDK/postback — check tracking before touching bids |
| Budget-pacing overspend | Average daily spend ≥ 30% above planned daily budget | Delivery expansion or an unintended budget change |

The seeded data plants one clear example of each. The detector also surfaces true secondary effects (for example, CPA spiking when conversion tracking breaks), which is realistic: one root cause often trips several rules.

## Data dictionary (summary)

| Field | Meaning |
| --- | --- |
| `spend` | Cost for the day, INR |
| `impressions` | Times ads were shown |
| `clicks` | Clicks on ads (must be ≤ impressions) |
| `conversions` | Tracked valuable actions (purchase, install, lead) |
| `revenue` | Attributed revenue for the day, INR |
| CTR | clicks ÷ impressions |
| CPC | spend ÷ clicks |
| CPA | spend ÷ conversions |
| ROAS | revenue ÷ spend |
| Conversion rate | conversions ÷ clicks |

CSV import format: `date,campaignId,spend,impressions,clicks,conversions,revenue`

## 60-second demo script

1. **Overview (15s):** "12 campaigns, 90 days, 1,080 daily records. KPIs compare the last period with the one before, so movement is obvious."
2. **Alerts (25s):** "The system flags problems automatically. This conversion-tracking drop is my favourite: clicks held but conversions vanished, which usually means a broken tag, not lost demand — so the suggested action is to verify tracking before touching bids."
3. **Explorer (10s):** "I can filter, drill into one campaign, add a note, and export exactly what I filtered."
4. **Sync & import (10s):** "Sync simulates API ingestion with a log. CSV import validates every row — watch it reject negative spend and clicks greater than impressions while importing the valid rows."

## What I learned / design decisions

<!-- Written for Nithyasri to edit in her own words. -->

- I made the demo data deterministic with a fixed-seed PRNG. That one decision made everything else easier: tests can assert exact behaviour, the planted anomalies always appear, and anyone cloning the repo sees the same dashboard I demo.
- I compared each campaign against its own baseline instead of using absolute thresholds. A small campaign and a large campaign can both be healthy; what matters is a sharp change from their own normal.
- The conversion-tracking rule taught me the most. The interesting signal is not "conversions fell" — it is "conversions fell *while clicks held*". That pattern points to broken tracking, and the right action is completely different from the action for lost demand.
- I kept validation line-level in CSV import: valid rows import, invalid rows are reported with line numbers and reasons. Failing the whole file because of one bad row is how real ingestion pipelines lose data.
- I avoided a chart library and wrote a small SVG chart instead. It kept the bundle light and forced me to think about axis labels, legends and accessibility rather than accepting defaults.

## Roadmap

- [ ] Deploy the demo and add screenshots above
- [ ] Replace the simulated sync with a real public API integration (OAuth + scheduled pull)
- [ ] Move persistence from `localStorage` to a Postgres-backed API (Node/Express)
- [ ] Add alert notifications (email/Slack) and alert history
- [ ] Add cohort/funnel views and creative-level breakdowns
- [ ] End-to-end tests for the main user flows

## License

MIT — see [LICENSE](LICENSE).
