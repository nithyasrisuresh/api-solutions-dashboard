import type { DailyMetric, DerivedMetrics } from './types';

const safeDivide = (numerator: number, denominator: number): number =>
  denominator > 0 ? numerator / denominator : 0;

/** Aggregate raw daily rows into totals plus derived ratios. */
export function aggregate(rows: DailyMetric[]): DerivedMetrics {
  const totals = rows.reduce(
    (acc, row) => ({
      spend: acc.spend + row.spend,
      impressions: acc.impressions + row.impressions,
      clicks: acc.clicks + row.clicks,
      conversions: acc.conversions + row.conversions,
      revenue: acc.revenue + row.revenue,
    }),
    { spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0 },
  );

  return {
    ...totals,
    ctr: safeDivide(totals.clicks, totals.impressions),
    cpc: safeDivide(totals.spend, totals.clicks),
    cpa: safeDivide(totals.spend, totals.conversions),
    roas: safeDivide(totals.revenue, totals.spend),
    conversionRate: safeDivide(totals.conversions, totals.clicks),
  };
}

/** Relative change from previous to current, e.g. 0.12 = +12%. */
export function relativeChange(current: number, previous: number): number {
  return previous !== 0 ? (current - previous) / Math.abs(previous) : 0;
}

export interface DailyTotal {
  date: string;
  spend: number;
  revenue: number;
  clicks: number;
  conversions: number;
}

/** Collapse rows into one total per date, sorted ascending. */
export function totalsByDate(rows: DailyMetric[]): DailyTotal[] {
  const byDate = new Map<string, DailyTotal>();
  for (const row of rows) {
    const existing = byDate.get(row.date) ?? {
      date: row.date,
      spend: 0,
      revenue: 0,
      clicks: 0,
      conversions: 0,
    };
    existing.spend += row.spend;
    existing.revenue += row.revenue;
    existing.clicks += row.clicks;
    existing.conversions += row.conversions;
    byDate.set(row.date, existing);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Split rows into the most recent `days` window and the window before it. */
export function splitPeriods(
  rows: DailyMetric[],
  days: number,
): { current: DailyMetric[]; previous: DailyMetric[] } {
  const dates = [...new Set(rows.map((r) => r.date))].sort();
  const currentDates = new Set(dates.slice(-days));
  const previousDates = new Set(dates.slice(-days * 2, -days));
  return {
    current: rows.filter((r) => currentDates.has(r.date)),
    previous: rows.filter((r) => previousDates.has(r.date)),
  };
}

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const inrPrecise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

export const formatINR = (value: number): string => inr.format(value);
export const formatINRPrecise = (value: number): string => inrPrecise.format(value);
export const formatCompact = (value: number): string => compact.format(value);
export const formatPercent = (ratio: number, digits = 2): string =>
  `${(ratio * 100).toFixed(digits)}%`;
export const formatChange = (change: number): string =>
  `${change >= 0 ? '+' : ''}${(change * 100).toFixed(1)}%`;
