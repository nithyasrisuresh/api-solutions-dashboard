import { formatINR } from '../lib/metrics';
import type { DailyTotal } from '../lib/metrics';

interface Props {
  data: DailyTotal[];
  title: string;
}

/** Lightweight two-series SVG line chart (spend vs revenue). No chart library. */
export function TrendChart({ data, title }: Props) {
  const width = 720;
  const height = 240;
  const padding = { top: 16, right: 16, bottom: 28, left: 64 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  if (data.length === 0) {
    return <p className="empty">No data for this period.</p>;
  }

  const max = Math.max(...data.flatMap((d) => [d.spend, d.revenue]), 1);
  const x = (i: number) => padding.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => padding.top + innerH - (v / max) * innerH;
  const line = (key: 'spend' | 'revenue') =>
    data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');

  const ticks = [0, 0.5, 1].map((f) => max * f);

  return (
    <figure className="chart" aria-label={title}>
      <figcaption className="chart-title">
        {title}
        <span className="legend">
          <span className="legend-spend" aria-hidden="true" /> Spend
          <span className="legend-revenue" aria-hidden="true" /> Revenue
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title}: spend versus revenue over ${data.length} days`}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={padding.left} x2={width - padding.right} y1={y(tick)} y2={y(tick)} className="gridline" />
            <text x={padding.left - 8} y={y(tick) + 4} textAnchor="end" className="axis-label">
              {formatINR(tick)}
            </text>
          </g>
        ))}
        <path d={line('revenue')} className="line-revenue" fill="none" />
        <path d={line('spend')} className="line-spend" fill="none" />
        <text x={padding.left} y={height - 6} className="axis-label">{data[0].date}</text>
        <text x={width - padding.right} y={height - 6} textAnchor="end" className="axis-label">
          {data[data.length - 1].date}
        </text>
      </svg>
    </figure>
  );
}
