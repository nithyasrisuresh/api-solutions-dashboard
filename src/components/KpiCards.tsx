import { formatChange, formatCompact, formatINR, formatINRPrecise, formatPercent, relativeChange } from '../lib/metrics';
import type { DerivedMetrics } from '../lib/types';

interface Props {
  current: DerivedMetrics;
  previous: DerivedMetrics;
}

export function KpiCards({ current, previous }: Props) {
  const cards: Array<{ label: string; value: string; change: number; invert?: boolean }> = [
    { label: 'Spend', value: formatINR(current.spend), change: relativeChange(current.spend, previous.spend) },
    { label: 'Impressions', value: formatCompact(current.impressions), change: relativeChange(current.impressions, previous.impressions) },
    { label: 'Clicks', value: formatCompact(current.clicks), change: relativeChange(current.clicks, previous.clicks) },
    { label: 'CTR', value: formatPercent(current.ctr), change: relativeChange(current.ctr, previous.ctr) },
    { label: 'CPC', value: formatINRPrecise(current.cpc), change: relativeChange(current.cpc, previous.cpc), invert: true },
    { label: 'Conversions', value: formatCompact(current.conversions), change: relativeChange(current.conversions, previous.conversions) },
    { label: 'CPA', value: formatINR(current.cpa), change: relativeChange(current.cpa, previous.cpa), invert: true },
    { label: 'ROAS', value: `${current.roas.toFixed(2)}x`, change: relativeChange(current.roas, previous.roas) },
  ];

  return (
    <section className="kpi-grid" aria-label="Key performance indicators">
      {cards.map((card) => {
        const good = card.invert ? card.change <= 0 : card.change >= 0;
        return (
          <article key={card.label} className="kpi-card">
            <h3>{card.label}</h3>
            <p className="kpi-value">{card.value}</p>
            <p className={good ? 'change good' : 'change bad'}>
              {formatChange(card.change)} <span>vs previous period</span>
            </p>
          </article>
        );
      })}
    </section>
  );
}
