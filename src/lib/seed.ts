import type { Campaign, DailyMetric } from './types';

/**
 * Deterministic seeded demo data.
 *
 * All advertisers and campaigns are fictional. The data is generated with a
 * fixed-seed PRNG so every clone of this repo produces exactly the same
 * dataset (12 campaigns x 90 days = 1,080 daily records), which makes the
 * anomaly-detection tests and the demo script reproducible.
 *
 * Five anomalies are planted in the final days so the alert centre has real
 * signal to detect:
 *  - CTR drop                  (Travelio Search)
 *  - CPA spike                 (FitKart Shopping)
 *  - Budget-pacing overspend   (UrbanNest Display)
 *  - CPC spike                 (SkillSpring Search)
 *  - Conversion-tracking drop  (FoodFleet App)
 */

export const SEED_DAYS = 90;
export const SEED_END_DATE = '2026-12-20';

interface CampaignSeed extends Campaign {
  baseImpressions: number;
  baseCtr: number;
  baseCpc: number;
  baseConversionRate: number;
  avgOrderValue: number;
}

const CAMPAIGN_SEEDS: CampaignSeed[] = [
  { id: 'travelio-search', name: 'Flights — Search Generic', advertiser: 'Travelio', channel: 'Search', status: 'Active', dailyBudget: 42000, baseImpressions: 68000, baseCtr: 0.052, baseCpc: 11.5, baseConversionRate: 0.023, avgOrderValue: 5400 },
  { id: 'travelio-video', name: 'Monsoon Getaways — Video', advertiser: 'Travelio', channel: 'Video', status: 'Active', dailyBudget: 26000, baseImpressions: 240000, baseCtr: 0.008, baseCpc: 13.5, baseConversionRate: 0.006, avgOrderValue: 5400 },
  { id: 'fitkart-shopping', name: 'Footwear Sale — Shopping', advertiser: 'FitKart', channel: 'Shopping', status: 'Active', dailyBudget: 34000, baseImpressions: 95000, baseCtr: 0.031, baseCpc: 11.2, baseConversionRate: 0.041, avgOrderValue: 2199 },
  { id: 'fitkart-app', name: 'App Installs — Android', advertiser: 'FitKart', channel: 'App', status: 'Learning', dailyBudget: 18000, baseImpressions: 150000, baseCtr: 0.014, baseCpc: 8.4, baseConversionRate: 0.052, avgOrderValue: 1499 },
  { id: 'urbannest-display', name: 'Festive Living — Display', advertiser: 'UrbanNest', channel: 'Display', status: 'Active', dailyBudget: 22000, baseImpressions: 310000, baseCtr: 0.0055, baseCpc: 12.8, baseConversionRate: 0.004, avgOrderValue: 8999 },
  { id: 'urbannest-search', name: 'Sofas — Search Brand', advertiser: 'UrbanNest', channel: 'Search', status: 'Active', dailyBudget: 28000, baseImpressions: 41000, baseCtr: 0.068, baseCpc: 9.8, baseConversionRate: 0.019, avgOrderValue: 8999 },
  { id: 'skillspring-search', name: 'Data Courses — Search', advertiser: 'SkillSpring', channel: 'Search', status: 'Active', dailyBudget: 31000, baseImpressions: 52000, baseCtr: 0.047, baseCpc: 12.6, baseConversionRate: 0.017, avgOrderValue: 12999 },
  { id: 'skillspring-video', name: 'Learner Stories — Video', advertiser: 'SkillSpring', channel: 'Video', status: 'Paused', dailyBudget: 15000, baseImpressions: 180000, baseCtr: 0.007, baseCpc: 11.9, baseConversionRate: 0.005, avgOrderValue: 12999 },
  { id: 'foodfleet-app', name: 'First Order — App', advertiser: 'FoodFleet', channel: 'App', status: 'Active', dailyBudget: 38000, baseImpressions: 205000, baseCtr: 0.018, baseCpc: 10.2, baseConversionRate: 0.086, avgOrderValue: 449 },
  { id: 'foodfleet-display', name: 'Weekend Offers — Display', advertiser: 'FoodFleet', channel: 'Display', status: 'Active', dailyBudget: 17000, baseImpressions: 260000, baseCtr: 0.0062, baseCpc: 10.5, baseConversionRate: 0.011, avgOrderValue: 449 },
  { id: 'glowlab-shopping', name: 'Skincare Essentials — Shopping', advertiser: 'GlowLab', channel: 'Shopping', status: 'Active', dailyBudget: 24000, baseImpressions: 76000, baseCtr: 0.036, baseCpc: 8.9, baseConversionRate: 0.047, avgOrderValue: 1149 },
  { id: 'glowlab-search', name: 'Serums — Search Generic', advertiser: 'GlowLab', channel: 'Search', status: 'Learning', dailyBudget: 20000, baseImpressions: 38000, baseCtr: 0.044, baseCpc: 11.8, baseConversionRate: 0.026, avgOrderValue: 1149 },
];

export const CAMPAIGNS: Campaign[] = CAMPAIGN_SEEDS.map(
  ({ baseImpressions: _i, baseCtr: _c, baseCpc: _p, baseConversionRate: _r, avgOrderValue: _a, ...campaign }) => campaign,
);

/** mulberry32: small deterministic PRNG, stable across runs and platforms. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDateDaysBefore(endIso: string, daysBefore: number): string {
  const end = new Date(`${endIso}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() - daysBefore);
  return end.toISOString().slice(0, 10);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function generateSeedMetrics(): DailyMetric[] {
  const random = mulberry32(20261221);
  const metrics: DailyMetric[] = [];

  for (const seed of CAMPAIGN_SEEDS) {
    for (let day = 0; day < SEED_DAYS; day += 1) {
      const daysFromEnd = SEED_DAYS - 1 - day;
      const date = isoDateDaysBefore(SEED_END_DATE, daysFromEnd);
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      const weekendFactor = weekday === 0 || weekday === 6 ? 1.12 : 1;
      const trendFactor = 1 + day * 0.0015;
      const noise = () => 0.9 + random() * 0.2;

      let impressions = seed.baseImpressions * weekendFactor * trendFactor * noise();
      let ctr = seed.baseCtr * noise();
      let cpc = seed.baseCpc * noise();
      let conversionRate = seed.baseConversionRate * noise();

      // Planted anomalies, only in the final days.
      if (seed.id === 'travelio-search' && daysFromEnd < 6) {
        ctr *= 0.38; // CTR drop: ad fatigue / relevance loss
      }
      if (seed.id === 'fitkart-shopping' && daysFromEnd < 7) {
        conversionRate *= 0.45; // CPA spike: fewer conversions per click
        cpc *= 1.15;
      }
      if (seed.id === 'urbannest-display' && daysFromEnd < 5) {
        impressions *= 1.9; // Budget-pacing overspend: delivery (and therefore spend) expands
      }
      if (seed.id === 'skillspring-search' && daysFromEnd < 6) {
        cpc *= 1.85; // CPC spike: auction pressure
      }
      if (seed.id === 'foodfleet-app' && daysFromEnd < 7) {
        conversionRate *= 0.04; // Conversion-tracking drop: clicks fine, conversions vanish
      }

      impressions = Math.max(0, Math.round(impressions));
      const clicks = Math.min(impressions, Math.round(impressions * ctr));
      const spend = round2(clicks * cpc);
      const conversions = Math.round(clicks * conversionRate);
      const revenue = round2(conversions * seed.avgOrderValue * noise());

      metrics.push({ date, campaignId: seed.id, spend, impressions, clicks, conversions, revenue });
    }
  }

  return metrics.sort((a, b) => a.date.localeCompare(b.date) || a.campaignId.localeCompare(b.campaignId));
}
