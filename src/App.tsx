import { useEffect, useMemo, useState } from 'react';
import { About } from './components/About';
import { AlertsPanel } from './components/AlertsPanel';
import { CampaignExplorer } from './components/CampaignExplorer';
import { KpiCards } from './components/KpiCards';
import { SyncPanel } from './components/SyncPanel';
import { TrendChart } from './components/TrendChart';
import { detectAnomalies } from './lib/anomalies';
import { parseMetricsCsv } from './lib/csv';
import { aggregate, formatINR, splitPeriods, totalsByDate } from './lib/metrics';
import { CAMPAIGNS, generateSeedMetrics } from './lib/seed';
import { clearStored, loadStored, saveStored } from './lib/storage';
import type { AlertStatus, Channel, DailyMetric, SyncLog } from './lib/types';

type Tab = 'overview' | 'campaigns' | 'alerts' | 'sync' | 'about';

const STORAGE_KEYS = {
  imported: 'api-dashboard:imported-metrics',
  alertStates: 'api-dashboard:alert-states',
  notes: 'api-dashboard:notes',
  syncLogs: 'api-dashboard:sync-logs',
};

const seedMetrics = generateSeedMetrics();

export default function App() {
  const [tab, setTab] = useState<Tab>('overview');
  const [rangeDays, setRangeDays] = useState(30);
  const [imported, setImported] = useState<DailyMetric[]>(() => loadStored(STORAGE_KEYS.imported, []));
  const [alertStates, setAlertStates] = useState<Record<string, AlertStatus>>(() =>
    loadStored(STORAGE_KEYS.alertStates, {}),
  );
  const [notes, setNotes] = useState<Record<string, string[]>>(() => loadStored(STORAGE_KEYS.notes, {}));
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>(() => loadStored(STORAGE_KEYS.syncLogs, []));

  useEffect(() => saveStored(STORAGE_KEYS.imported, imported), [imported]);
  useEffect(() => saveStored(STORAGE_KEYS.alertStates, alertStates), [alertStates]);
  useEffect(() => saveStored(STORAGE_KEYS.notes, notes), [notes]);
  useEffect(() => saveStored(STORAGE_KEYS.syncLogs, syncLogs), [syncLogs]);

  const metrics = useMemo(() => {
    const byKey = new Map<string, DailyMetric>();
    for (const row of [...seedMetrics, ...imported]) {
      byKey.set(`${row.date}:${row.campaignId}`, row);
    }
    return [...byKey.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [imported]);

  const alerts = useMemo(() => detectAnomalies(CAMPAIGNS, metrics), [metrics]);
  const openAlerts = alerts.filter((a) => (alertStates[a.id] ?? 'open') === 'open').length;

  const { current, previous } = useMemo(() => splitPeriods(metrics, rangeDays), [metrics, rangeDays]);
  const currentTotals = useMemo(() => aggregate(current), [current]);
  const previousTotals = useMemo(() => aggregate(previous), [previous]);

  const channelRows = useMemo(() => {
    const channels: Channel[] = ['Search', 'Video', 'Display', 'Shopping', 'App'];
    return channels.map((channel) => {
      const ids = new Set(CAMPAIGNS.filter((c) => c.channel === channel).map((c) => c.id));
      return { channel, totals: aggregate(current.filter((m) => ids.has(m.campaignId))) };
    });
  }, [current]);

  const campaignTotals = useMemo(
    () =>
      CAMPAIGNS.map((campaign) => ({
        campaign,
        totals: aggregate(current.filter((m) => m.campaignId === campaign.id)),
      })).sort((a, b) => b.totals.roas - a.totals.roas),
    [current],
  );

  const addNote = (key: string, note: string) =>
    setNotes((prev) => ({ ...prev, [key]: [...(prev[key] ?? []), note] }));

  const handleSyncNow = () => {
    const started = performance.now();
    const log: SyncLog = {
      id: `sync-${Date.now()}`,
      timestamp: new Date().toISOString(),
      recordsProcessed: metrics.length,
      status: 'success',
      durationMs: Math.max(1, Math.round(performance.now() - started + 120)),
      source: 'Simulated ads reporting API',
    };
    setSyncLogs((prev) => [log, ...prev].slice(0, 20));
  };

  const handleImportCsv = (text: string): string[] => {
    const result = parseMetricsCsv(text, new Set(CAMPAIGNS.map((c) => c.id)));
    if (result.rows.length > 0) {
      setImported((prev) => {
        const byKey = new Map(prev.map((r) => [`${r.date}:${r.campaignId}`, r]));
        result.rows.forEach((r) => byKey.set(`${r.date}:${r.campaignId}`, r));
        return [...byKey.values()];
      });
      setSyncLogs((prev) =>
        [
          {
            id: `sync-${Date.now()}`,
            timestamp: new Date().toISOString(),
            recordsProcessed: result.rows.length,
            status: result.errors.length > 0 ? ('partial' as const) : ('success' as const),
            durationMs: 42,
            source: 'CSV import',
          },
          ...prev,
        ].slice(0, 20),
      );
    }
    return result.errors;
  };

  const handleReset = () => {
    clearStored(Object.values(STORAGE_KEYS));
    setImported([]);
    setAlertStates({});
    setNotes({});
    setSyncLogs([]);
  };

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'campaigns', label: 'Campaigns' },
    { id: 'alerts', label: `Alerts${openAlerts ? ` (${openAlerts} open)` : ''}` },
    { id: 'sync', label: 'Sync & Import' },
    { id: 'about', label: 'About / Architecture' },
  ];

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>API Solutions Dashboard</h1>
          <p>Advertiser campaign analytics with rule-based anomaly detection.</p>
        </div>
        <p className="demo-badge">Seeded demo data · INR · Not connected to Google Ads</p>
      </header>

      <nav className="tabs" aria-label="Dashboard sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'tab active' : 'tab'}
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'overview' && (
          <>
            <div className="toolbar">
              <label>
                Period
                <select value={rangeDays} onChange={(e) => setRangeDays(Number(e.target.value))}>
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                </select>
              </label>
              <p className="muted">
                {CAMPAIGNS.length} campaigns · {metrics.length.toLocaleString('en-IN')} daily records ·{' '}
                {alerts.length} anomalies detected
              </p>
            </div>
            <KpiCards current={currentTotals} previous={previousTotals} />
            <TrendChart data={totalsByDate(current)} title="Spend vs revenue" />
            <div className="two-col">
              <article className="panel">
                <h3>Channel breakdown</h3>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th scope="col">Channel</th><th scope="col">Spend</th><th scope="col">Revenue</th><th scope="col">ROAS</th></tr></thead>
                    <tbody>
                      {channelRows.map(({ channel, totals }) => (
                        <tr key={channel}>
                          <td>{channel}</td>
                          <td>{formatINR(totals.spend)}</td>
                          <td>{formatINR(totals.revenue)}</td>
                          <td>{totals.roas.toFixed(2)}x</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
              <article className="panel">
                <h3>Top &amp; bottom campaigns by ROAS</h3>
                <h4>Top</h4>
                <ul>
                  {campaignTotals.slice(0, 3).map(({ campaign, totals }) => (
                    <li key={campaign.id}>{campaign.name} — {totals.roas.toFixed(2)}x</li>
                  ))}
                </ul>
                <h4>Bottom</h4>
                <ul>
                  {campaignTotals.slice(-3).reverse().map(({ campaign, totals }) => (
                    <li key={campaign.id}>{campaign.name} — {totals.roas.toFixed(2)}x</li>
                  ))}
                </ul>
              </article>
            </div>
          </>
        )}

        {tab === 'campaigns' && (
          <CampaignExplorer campaigns={CAMPAIGNS} metrics={metrics} notes={notes} onAddNote={addNote} />
        )}

        {tab === 'alerts' && (
          <AlertsPanel
            alerts={alerts}
            campaigns={CAMPAIGNS}
            alertStates={alertStates}
            onSetStatus={(id, status) => setAlertStates((prev) => ({ ...prev, [id]: status }))}
            notes={notes}
            onAddNote={addNote}
          />
        )}

        {tab === 'sync' && (
          <SyncPanel
            syncLogs={syncLogs}
            onSyncNow={handleSyncNow}
            onImportCsv={handleImportCsv}
            onResetDemo={handleReset}
          />
        )}

        {tab === 'about' && <About />}
      </main>

      <footer>
        <p>Portfolio project by Nithyasri Suresh. Demo data only — fictional advertisers, no real client data.</p>
      </footer>
    </div>
  );
}
