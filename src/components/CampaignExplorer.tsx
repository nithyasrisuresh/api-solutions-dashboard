import { useMemo, useState } from 'react';
import { metricsToCsv } from '../lib/csv';
import { aggregate, formatINR, formatPercent, totalsByDate } from '../lib/metrics';
import type { Campaign, Channel, DailyMetric } from '../lib/types';
import { TrendChart } from './TrendChart';

interface Props {
  campaigns: Campaign[];
  metrics: DailyMetric[];
  notes: Record<string, string[]>;
  onAddNote: (key: string, note: string) => void;
}

type SortKey = 'spend' | 'ctr' | 'cpa' | 'roas' | 'conversions';
const CHANNELS: Array<'All' | Channel> = ['All', 'Search', 'Video', 'Display', 'Shopping', 'App'];

export function CampaignExplorer({ campaigns, metrics, notes, onAddNote }: Props) {
  const [query, setQuery] = useState('');
  const [channel, setChannel] = useState<'All' | Channel>('All');
  const [status, setStatus] = useState('All');
  const [sortKey, setSortKey] = useState<SortKey>('spend');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const rows = useMemo(() => {
    return campaigns
      .map((campaign) => ({
        campaign,
        totals: aggregate(metrics.filter((m) => m.campaignId === campaign.id)),
      }))
      .filter(({ campaign }) =>
        (channel === 'All' || campaign.channel === channel) &&
        (status === 'All' || campaign.status === status) &&
        `${campaign.name} ${campaign.advertiser}`.toLowerCase().includes(query.toLowerCase()),
      )
      .sort((a, b) => b.totals[sortKey] - a.totals[sortKey]);
  }, [campaigns, metrics, channel, status, query, sortKey]);

  const selected = campaigns.find((c) => c.id === selectedId) ?? null;
  const selectedMetrics = selected ? metrics.filter((m) => m.campaignId === selected.id) : [];

  const exportCsv = () => {
    const ids = new Set(rows.map((r) => r.campaign.id));
    const csv = metricsToCsv(metrics.filter((m) => ids.has(m.campaignId)));
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campaign-metrics.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="Campaign explorer">
      <div className="toolbar">
        <label>
          Search
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Campaign or advertiser" />
        </label>
        <label>
          Channel
          <select value={channel} onChange={(e) => setChannel(e.target.value as 'All' | Channel)}>
            {CHANNELS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {['All', 'Active', 'Paused', 'Learning'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Sort by
          <select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)}>
            <option value="spend">Spend</option>
            <option value="ctr">CTR</option>
            <option value="cpa">CPA</option>
            <option value="roas">ROAS</option>
            <option value="conversions">Conversions</option>
          </select>
        </label>
        <button type="button" onClick={exportCsv}>Export filtered CSV</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Campaign</th><th scope="col">Channel</th><th scope="col">Status</th>
              <th scope="col">Spend</th><th scope="col">CTR</th><th scope="col">CPA</th>
              <th scope="col">ROAS</th><th scope="col">Conversions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ campaign, totals }) => (
              <tr key={campaign.id}>
                <td>
                  <button type="button" className="link-button" onClick={() => setSelectedId(campaign.id)}>
                    {campaign.name}
                  </button>
                  <span className="muted"> · {campaign.advertiser}</span>
                </td>
                <td>{campaign.channel}</td>
                <td>{campaign.status}</td>
                <td>{formatINR(totals.spend)}</td>
                <td>{formatPercent(totals.ctr)}</td>
                <td>{formatINR(totals.cpa)}</td>
                <td>{totals.roas.toFixed(2)}x</td>
                <td>{totals.conversions.toLocaleString('en-IN')}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={8} className="empty">No campaigns match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <article className="panel" aria-label={`Details for ${selected.name}`}>
          <h3>{selected.name} <span className="muted">({selected.advertiser} · {selected.channel} · {selected.status})</span></h3>
          <p>Planned daily budget: {formatINR(selected.dailyBudget)}</p>
          <TrendChart data={totalsByDate(selectedMetrics)} title={`${selected.name} trend`} />
          <h4>Notes</h4>
          <ul>
            {(notes[selected.id] ?? []).map((note, i) => <li key={`${note}-${i}`}>{note}</li>)}
            {(notes[selected.id] ?? []).length === 0 && <li className="muted">No notes yet.</li>}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (noteDraft.trim()) {
                onAddNote(selected.id, noteDraft.trim());
                setNoteDraft('');
              }
            }}
          >
            <label>
              Add a note
              <input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="e.g. Creative refresh scheduled" />
            </label>
            <button type="submit">Save note</button>
          </form>
        </article>
      )}
    </section>
  );
}
