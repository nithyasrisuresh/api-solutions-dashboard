import { aggregate, relativeChange } from './metrics';
import type { AnomalyAlert, Campaign, DailyMetric } from './types';

/**
 * Rule-based anomaly detection.
 *
 * Each rule compares a campaign's recent window (last 7 days in the data)
 * against its own baseline (the 28 days before that). Using the campaign as
 * its own control avoids flagging campaigns that are simply small or seasonal
 * in absolute terms. Thresholds are deliberately conservative so the alert
 * centre stays signal, not noise.
 */

export const RECENT_DAYS = 7;
export const BASELINE_DAYS = 28;

interface Rule {
  id: string;
  title: string;
  metric: string;
  /** Returns an alert when the rule fires, otherwise null. */
  evaluate: (ctx: RuleContext) => AnomalyAlert | null;
}

interface RuleContext {
  campaign: Campaign;
  recent: ReturnType<typeof aggregate>;
  baseline: ReturnType<typeof aggregate>;
  recentDays: number;
}

function severityFor(change: number, highAt: number, mediumAt: number): AnomalyAlert['severity'] {
  const magnitude = Math.abs(change);
  if (magnitude >= highAt) return 'high';
  if (magnitude >= mediumAt) return 'medium';
  return 'low';
}

function makeAlert(
  ctx: RuleContext,
  rule: string,
  title: string,
  metric: string,
  observed: number,
  expected: number,
  likelyCause: string,
  suggestedAction: string,
  highAt: number,
  mediumAt: number,
): AnomalyAlert {
  const change = relativeChange(observed, expected);
  return {
    id: `${ctx.campaign.id}:${rule}`,
    campaignId: ctx.campaign.id,
    rule,
    title,
    severity: severityFor(change, highAt, mediumAt),
    metric,
    observed,
    expected,
    change,
    likelyCause,
    suggestedAction,
  };
}

export const ANOMALY_RULES: Rule[] = [
  {
    id: 'ctr-drop',
    title: 'CTR dropped sharply',
    metric: 'CTR',
    evaluate: (ctx) =>
      ctx.baseline.ctr > 0 && relativeChange(ctx.recent.ctr, ctx.baseline.ctr) <= -0.4
        ? makeAlert(
            ctx, 'ctr-drop', 'CTR dropped sharply', 'CTR',
            ctx.recent.ctr, ctx.baseline.ctr,
            'Ad fatigue, a relevance/quality drop, or a tracking/placement change.',
            'Refresh creative and headlines, check search terms/placements, and verify landing-page relevance.',
            0.6, 0.45,
          )
        : null,
  },
  {
    id: 'cpa-spike',
    title: 'Cost per conversion spiked',
    metric: 'CPA',
    evaluate: (ctx) =>
      ctx.baseline.cpa > 0 && relativeChange(ctx.recent.cpa, ctx.baseline.cpa) >= 0.6
        ? makeAlert(
            ctx, 'cpa-spike', 'Cost per conversion spiked', 'CPA',
            ctx.recent.cpa, ctx.baseline.cpa,
            'Conversion rate fell and/or auction costs rose, so each conversion costs much more.',
            'Check landing-page and checkout health, review audience/device splits, and consider bid or budget caps until CPA stabilises.',
            1.0, 0.75,
          )
        : null,
  },
  {
    id: 'cpc-spike',
    title: 'Cost per click spiked',
    metric: 'CPC',
    evaluate: (ctx) =>
      ctx.baseline.cpc > 0 && relativeChange(ctx.recent.cpc, ctx.baseline.cpc) >= 0.5
        ? makeAlert(
            ctx, 'cpc-spike', 'Cost per click spiked', 'CPC',
            ctx.recent.cpc, ctx.baseline.cpc,
            'Increased auction competition or a bid/budget change raised click costs.',
            'Review auction insights and keyword/placement bids; check whether a competitor entered the auction.',
            0.8, 0.6,
          )
        : null,
  },
  {
    id: 'conversion-tracking-drop',
    title: 'Conversions collapsed while clicks held',
    metric: 'Conversion rate',
    evaluate: (ctx) =>
      ctx.baseline.conversionRate > 0 &&
      relativeChange(ctx.recent.conversionRate, ctx.baseline.conversionRate) <= -0.7 &&
      relativeChange(ctx.recent.clicks / Math.max(ctx.recentDays, 1), ctx.baseline.clicks / BASELINE_DAYS) > -0.4
        ? makeAlert(
            ctx, 'conversion-tracking-drop', 'Conversions collapsed while clicks held', 'Conversion rate',
            ctx.recent.conversionRate, ctx.baseline.conversionRate,
            'Clicks are broadly stable but conversions vanished — this pattern usually means broken conversion tracking (tag, SDK or postback), not lost demand.',
            'Verify the conversion tag/SDK and test a conversion end to end before changing bids or budgets.',
            0.9, 0.8,
          )
        : null,
  },
  {
    id: 'budget-pacing-overspend',
    title: 'Spending well above daily budget',
    metric: 'Avg daily spend',
    evaluate: (ctx) => {
      const avgDailySpend = ctx.recent.spend / Math.max(ctx.recentDays, 1);
      return ctx.campaign.dailyBudget > 0 && avgDailySpend >= ctx.campaign.dailyBudget * 1.3
        ? makeAlert(
            ctx, 'budget-pacing-overspend', 'Spending well above daily budget', 'Avg daily spend',
            avgDailySpend, ctx.campaign.dailyBudget,
            'Delivery expanded (new placements, audience or budget change) and pacing is overshooting the planned daily budget.',
            'Confirm the budget change was intentional; add pacing caps or split the campaign if spend must stay near plan.',
            0.8, 0.5,
          )
        : null;
    },
  },
];

/**
 * Detect anomalies for every campaign. Returns [] for empty or too-short
 * data instead of throwing, so the UI can render an empty state.
 */
export function detectAnomalies(campaigns: Campaign[], rows: DailyMetric[]): AnomalyAlert[] {
  if (campaigns.length === 0 || rows.length === 0) return [];

  const dates = [...new Set(rows.map((r) => r.date))].sort();
  if (dates.length < RECENT_DAYS + 7) return [];

  const recentDates = new Set(dates.slice(-RECENT_DAYS));
  const baselineDates = new Set(dates.slice(-(RECENT_DAYS + BASELINE_DAYS), -RECENT_DAYS));

  const alerts: AnomalyAlert[] = [];
  for (const campaign of campaigns) {
    const recentRows = rows.filter((r) => r.campaignId === campaign.id && recentDates.has(r.date));
    const baselineRows = rows.filter((r) => r.campaignId === campaign.id && baselineDates.has(r.date));
    if (recentRows.length === 0 || baselineRows.length === 0) continue;

    const ctx: RuleContext = {
      campaign,
      recent: aggregate(recentRows),
      baseline: aggregate(baselineRows),
      recentDays: recentRows.length,
    };
    for (const rule of ANOMALY_RULES) {
      const alert = rule.evaluate(ctx);
      if (alert) alerts.push(alert);
    }
  }

  const severityRank = { high: 0, medium: 1, low: 2 } as const;
  return alerts.sort(
    (a, b) => severityRank[a.severity] - severityRank[b.severity] || Math.abs(b.change) - Math.abs(a.change),
  );
}
