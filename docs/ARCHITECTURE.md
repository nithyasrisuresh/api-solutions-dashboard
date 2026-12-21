# Architecture

## Purpose

This project demonstrates the shape of an advertiser analytics / solutions-engineering tool: ingest campaign performance data, validate it, store daily metrics, compute derived KPIs, detect anomalies against each campaign's own baseline, and present alerts with likely causes and suggested actions.

All data in this repo is seeded demo data. There is no connection to Google Ads or any real advertiser account.

## Data flow

```
Ads reporting API (simulated) ─┐
                               ├─> Ingestion & validation ─> Daily metrics store
CSV upload ────────────────────┘        (line-level errors)        │
                                                                    v
Dashboard <─ Analytics layer (derived metrics + anomaly rules) <────┘
```

### Ingestion & validation (`src/lib/csv.ts`, Sync panel)

- CSV rows are validated line by line. Valid rows import; invalid rows are reported with line numbers and reasons.
- Checks: header shape, ISO date, known campaign ID, numeric fields, non-negative values, `clicks <= impressions`, `conversions <= clicks`.
- Imported rows upsert by `(date, campaignId)`, so re-importing a corrected file replaces rather than duplicates.
- "Sync now" simulates a scheduled API ingestion run and appends to a sync log (timestamp, records processed, status, duration, source).

### Store (seeded data + `localStorage`)

- `src/lib/seed.ts` generates a deterministic dataset: 12 campaigns × 90 days = 1,080 records, using a fixed-seed PRNG (mulberry32).
- Imported rows, alert states, notes and sync logs persist in `localStorage` via `src/lib/storage.ts`.
- Five anomalies are planted in the final days (CTR drop, CPA spike, budget-pacing overspend, CPC spike, conversion-tracking drop) so detection is demonstrable and testable.

### Analytics layer (`src/lib/metrics.ts`, `src/lib/anomalies.ts`)

- Derived metrics are always computed from totals, never averaged from daily ratios: CTR = clicks/impressions, CPC = spend/clicks, CPA = spend/conversions, ROAS = revenue/spend, conversion rate = conversions/clicks. Zero denominators return 0 rather than `NaN`/`Infinity`.
- Anomaly rules compare the most recent 7 days with the previous 28-day baseline **for the same campaign**. Self-baselining avoids flagging campaigns that are merely small or seasonal.
- Rules are data-driven objects in one module, each returning observed vs expected, severity, likely cause and suggested action. Adding a rule does not touch UI code.

### Dashboard (`src/App.tsx`, `src/components/`)

- Overview: KPI cards with period comparison, SVG spend-vs-revenue trend, channel breakdown, top/bottom campaigns.
- Campaign explorer: search/filter/sort, drill-down, notes, filtered CSV export.
- Alerts: acknowledge/resolve/reopen with persisted state, per-alert notes.
- Sync & Import: simulated sync log, CSV paste/upload with validation errors, demo reset.
- About: architecture, data dictionary, rules, demo script.
- Accessible labels, keyboard focus states, responsive layout, INR formatting (`en-IN`).

## Production mapping

| Demo piece | Production equivalent |
| --- | --- |
| Simulated sync | Scheduled job calling the ads reporting API with OAuth, retries and backoff |
| CSV validation | Same validation in the ingestion service; rejected rows to a dead-letter table with reasons |
| Seeded data + localStorage | Postgres `campaigns` and `daily_metrics` tables, upsert on `(date, campaign_id)` |
| `src/lib/metrics.ts` | SQL aggregations or an analytics API returning derived metrics |
| `src/lib/anomalies.ts` | Scheduled detection job writing alerts to a table; notifications via email/Slack |
| React frontend | Same frontend against the analytics API |

## Design decisions

1. **Deterministic seed data.** Reproducible demos and exact test assertions beat realistic randomness.
2. **Self-baselining anomaly rules.** Change from a campaign's own normal is the signal; absolute thresholds create noise.
3. **Line-level import validation.** Partial success with precise errors beats all-or-nothing failure.
4. **No chart library.** A small accessible SVG chart keeps the bundle light and the rendering predictable.
5. **Honest labelling.** Demo data is labelled everywhere it appears. A portfolio project should never imply real client results it does not have.
