export type Channel = 'Search' | 'Video' | 'Display' | 'Shopping' | 'App';
export type CampaignStatus = 'Active' | 'Paused' | 'Learning';

export interface Campaign {
  id: string;
  name: string;
  advertiser: string;
  channel: Channel;
  status: CampaignStatus;
  /** Planned daily budget in INR, used by the budget-pacing anomaly rule. */
  dailyBudget: number;
}

/** One day of performance for one campaign. Money values are in INR. */
export interface DailyMetric {
  date: string; // ISO date, YYYY-MM-DD
  campaignId: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
}

export interface DerivedMetrics {
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  ctr: number; // clicks / impressions
  cpc: number; // spend / clicks
  cpa: number; // spend / conversions
  roas: number; // revenue / spend
  conversionRate: number; // conversions / clicks
}

export type AlertSeverity = 'high' | 'medium' | 'low';
export type AlertStatus = 'open' | 'acknowledged' | 'resolved';

export interface AnomalyAlert {
  id: string;
  campaignId: string;
  rule: string;
  title: string;
  severity: AlertSeverity;
  metric: string;
  observed: number;
  expected: number;
  /** Signed relative change, e.g. -0.62 means 62% below baseline. */
  change: number;
  likelyCause: string;
  suggestedAction: string;
}

export interface SyncLog {
  id: string;
  timestamp: string;
  recordsProcessed: number;
  status: 'success' | 'partial';
  durationMs: number;
  source: string;
}
