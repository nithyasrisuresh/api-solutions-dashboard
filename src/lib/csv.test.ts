import { describe, expect, it } from 'vitest';
import { CSV_HEADER, metricsToCsv, parseMetricsCsv, SAMPLE_CSV } from './csv';
import { CAMPAIGNS } from './seed';

const knownIds = new Set(CAMPAIGNS.map((c) => c.id));

describe('parseMetricsCsv', () => {
  it('imports valid rows and reports invalid rows with line numbers', () => {
    const result = parseMetricsCsv(SAMPLE_CSV, knownIds);
    // 4 valid rows; negative spend and clicks > impressions are rejected.
    expect(result.rows).toHaveLength(4);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0]).toContain('Line 6');
    expect(result.errors[0]).toContain('negative');
    expect(result.errors[1]).toContain('Line 7');
    expect(result.errors[1]).toContain('clicks');
  });

  it('rejects a wrong header', () => {
    const result = parseMetricsCsv('date,spend\n2026-12-21,100', knownIds);
    expect(result.rows).toHaveLength(0);
    expect(result.errors[0]).toContain('expected header');
  });

  it('rejects unknown campaigns, bad dates and non-numbers', () => {
    const text = [
      CSV_HEADER,
      '21-12-2026,travelio-search,100,1000,50,2,900',
      '2026-12-21,unknown-campaign,100,1000,50,2,900',
      '2026-12-21,travelio-search,abc,1000,50,2,900',
    ].join('\n');
    const result = parseMetricsCsv(text, knownIds);
    expect(result.rows).toHaveLength(0);
    expect(result.errors).toHaveLength(3);
  });

  it('handles empty input', () => {
    expect(parseMetricsCsv('', knownIds).errors).toEqual(['File is empty.']);
  });

  it('round-trips through metricsToCsv', () => {
    const parsed = parseMetricsCsv(SAMPLE_CSV, knownIds);
    const reparsed = parseMetricsCsv(metricsToCsv(parsed.rows), knownIds);
    expect(reparsed.errors).toEqual([]);
    expect(reparsed.rows).toEqual(parsed.rows);
  });
});
