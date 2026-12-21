import { describe, expect, it } from 'vitest';
import { detectAnomalies } from './anomalies';
import { CAMPAIGNS, generateSeedMetrics } from './seed';

describe('detectAnomalies', () => {
  const alerts = detectAnomalies(CAMPAIGNS, generateSeedMetrics());
  const byRuleAndCampaign = new Set(alerts.map((a) => `${a.campaignId}:${a.rule}`));

  it('detects each planted anomaly', () => {
    expect(byRuleAndCampaign.has('travelio-search:ctr-drop')).toBe(true);
    expect(byRuleAndCampaign.has('fitkart-shopping:cpa-spike')).toBe(true);
    expect(byRuleAndCampaign.has('urbannest-display:budget-pacing-overspend')).toBe(true);
    expect(byRuleAndCampaign.has('skillspring-search:cpc-spike')).toBe(true);
    expect(byRuleAndCampaign.has('foodfleet-app:conversion-tracking-drop')).toBe(true);
  });

  it('alerts carry observed vs expected, cause and action', () => {
    for (const alert of alerts) {
      expect(alert.observed).not.toBe(alert.expected);
      expect(alert.likelyCause.length).toBeGreaterThan(10);
      expect(alert.suggestedAction.length).toBeGreaterThan(10);
      expect(['high', 'medium', 'low']).toContain(alert.severity);
    }
  });

  it('does not crash on empty or short data', () => {
    expect(detectAnomalies([], [])).toEqual([]);
    expect(detectAnomalies(CAMPAIGNS, [])).toEqual([]);
    expect(detectAnomalies(CAMPAIGNS, generateSeedMetrics().slice(0, 24))).toEqual([]);
  });

  it('sorts high severity first', () => {
    const rank = { high: 0, medium: 1, low: 2 } as const;
    const ranks = alerts.map((a) => rank[a.severity]);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });
});
