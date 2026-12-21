import { describe, expect, it } from 'vitest';
import { aggregate, relativeChange, splitPeriods, totalsByDate } from './metrics';
import { CAMPAIGNS, generateSeedMetrics, SEED_DAYS } from './seed';
import type { DailyMetric } from './types';

const row = (overrides: Partial<DailyMetric>): DailyMetric => ({
  date: '2026-12-01',
  campaignId: 'a',
  spend: 1000,
  impressions: 10000,
  clicks: 500,
  conversions: 25,
  revenue: 5000,
  ...overrides,
});

describe('aggregate', () => {
  it('computes derived metrics from totals', () => {
    const result = aggregate([row({}), row({ date: '2026-12-02' })]);
    expect(result.spend).toBe(2000);
    expect(result.ctr).toBeCloseTo(0.05);
    expect(result.cpc).toBeCloseTo(2);
    expect(result.cpa).toBeCloseTo(40);
    expect(result.roas).toBeCloseTo(5);
    expect(result.conversionRate).toBeCloseTo(0.05);
  });

  it('returns zeros instead of NaN/Infinity for empty data', () => {
    const result = aggregate([]);
    expect(result.ctr).toBe(0);
    expect(result.cpc).toBe(0);
    expect(result.cpa).toBe(0);
    expect(result.roas).toBe(0);
  });

  it('handles zero denominators', () => {
    const result = aggregate([row({ impressions: 0, clicks: 0, conversions: 0, spend: 0 })]);
    expect(Number.isFinite(result.ctr)).toBe(true);
    expect(Number.isFinite(result.cpa)).toBe(true);
  });
});

describe('relativeChange', () => {
  it('computes signed change', () => {
    expect(relativeChange(120, 100)).toBeCloseTo(0.2);
    expect(relativeChange(80, 100)).toBeCloseTo(-0.2);
    expect(relativeChange(10, 0)).toBe(0);
  });
});

describe('totalsByDate and splitPeriods', () => {
  it('groups by date and splits recent vs previous windows', () => {
    const rows = Array.from({ length: 20 }, (_, i) =>
      row({ date: `2026-12-${String(i + 1).padStart(2, '0')}` }),
    );
    expect(totalsByDate(rows)).toHaveLength(20);
    const { current, previous } = splitPeriods(rows, 7);
    expect(current).toHaveLength(7);
    expect(previous).toHaveLength(7);
    expect(current[0].date).toBe('2026-12-14');
  });
});

describe('seed data', () => {
  it('is deterministic: 12 campaigns x 90 days = 1,080 records', () => {
    const first = generateSeedMetrics();
    const second = generateSeedMetrics();
    expect(CAMPAIGNS).toHaveLength(12);
    expect(first).toHaveLength(12 * SEED_DAYS);
    expect(first).toEqual(second);
  });

  it('is internally consistent (clicks <= impressions, non-negative values)', () => {
    for (const metric of generateSeedMetrics()) {
      expect(metric.clicks).toBeLessThanOrEqual(metric.impressions);
      expect(metric.spend).toBeGreaterThanOrEqual(0);
      expect(metric.conversions).toBeGreaterThanOrEqual(0);
      expect(metric.revenue).toBeGreaterThanOrEqual(0);
    }
  });

  it('covers all five channels', () => {
    expect(new Set(CAMPAIGNS.map((c) => c.channel))).toEqual(
      new Set(['Search', 'Video', 'Display', 'Shopping', 'App']),
    );
  });
});
