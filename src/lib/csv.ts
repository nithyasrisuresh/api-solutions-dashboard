import type { DailyMetric } from './types';

/**
 * CSV import/export for daily campaign metrics.
 *
 * Expected header:
 *   date,campaignId,spend,impressions,clicks,conversions,revenue
 *
 * Validation is line-level: valid rows import, invalid rows are reported with
 * their line number and reason instead of failing the whole file.
 */

export const CSV_HEADER = 'date,campaignId,spend,impressions,clicks,conversions,revenue';

export interface CsvImportResult {
  rows: DailyMetric[];
  errors: string[];
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseMetricsCsv(text: string, knownCampaignIds: Set<string>): CsvImportResult {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const rows: DailyMetric[] = [];
  const errors: string[] = [];

  if (lines.length === 0) {
    return { rows, errors: ['File is empty.'] };
  }

  const header = lines[0].trim();
  if (header !== CSV_HEADER) {
    return { rows, errors: [`Line 1: expected header "${CSV_HEADER}" but found "${header}".`] };
  }

  for (let i = 1; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const parts = lines[i].split(',').map((p) => p.trim());
    if (parts.length !== 7) {
      errors.push(`Line ${lineNo}: expected 7 columns, found ${parts.length}.`);
      continue;
    }
    const [date, campaignId, spendRaw, impressionsRaw, clicksRaw, conversionsRaw, revenueRaw] = parts;

    if (!DATE_RE.test(date) || Number.isNaN(Date.parse(date))) {
      errors.push(`Line ${lineNo}: invalid date "${date}" (expected YYYY-MM-DD).`);
      continue;
    }
    if (!knownCampaignIds.has(campaignId)) {
      errors.push(`Line ${lineNo}: unknown campaignId "${campaignId}".`);
      continue;
    }

    const numeric = [spendRaw, impressionsRaw, clicksRaw, conversionsRaw, revenueRaw].map(Number);
    if (numeric.some((n) => Number.isNaN(n))) {
      errors.push(`Line ${lineNo}: spend, impressions, clicks, conversions and revenue must be numbers.`);
      continue;
    }
    const [spend, impressions, clicks, conversions, revenue] = numeric;

    if ([spend, impressions, clicks, conversions, revenue].some((n) => n < 0)) {
      errors.push(`Line ${lineNo}: values cannot be negative.`);
      continue;
    }
    if (clicks > impressions) {
      errors.push(`Line ${lineNo}: clicks (${clicks}) cannot exceed impressions (${impressions}).`);
      continue;
    }
    if (conversions > clicks && clicks > 0) {
      errors.push(`Line ${lineNo}: conversions (${conversions}) cannot exceed clicks (${clicks}).`);
      continue;
    }

    rows.push({ date, campaignId, spend, impressions, clicks, conversions, revenue });
  }

  return { rows, errors };
}

export function metricsToCsv(rows: DailyMetric[]): string {
  const body = rows.map((r) =>
    [r.date, r.campaignId, r.spend.toFixed(2), r.impressions, r.clicks, r.conversions, r.revenue.toFixed(2)].join(','),
  );
  return [CSV_HEADER, ...body].join('\n');
}

export const SAMPLE_CSV = [
  CSV_HEADER,
  '2026-12-21,travelio-search,41250.00,68400,1180,27,145800.00',
  '2026-12-21,fitkart-shopping,33800.00,95200,2940,121,266079.00',
  '2026-12-21,glowlab-search,19800.00,38100,1670,43,49407.00',
  '2026-12-21,foodfleet-app,37900.00,204800,3680,9,4041.00',
  '2026-12-21,urbannest-display,-500.00,310000,1700,7,62993.00',
  '2026-12-21,skillspring-search,30900.00,51900,99999,41,532959.00',
].join('\n');
