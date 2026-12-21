import { useState } from 'react';
import { formatChange, formatINR, formatINRPrecise, formatPercent } from '../lib/metrics';
import type { AlertStatus, AnomalyAlert, Campaign } from '../lib/types';

interface Props {
  alerts: AnomalyAlert[];
  campaigns: Campaign[];
  alertStates: Record<string, AlertStatus>;
  onSetStatus: (alertId: string, status: AlertStatus) => void;
  notes: Record<string, string[]>;
  onAddNote: (key: string, note: string) => void;
}

function formatMetric(metric: string, value: number): string {
  if (metric === 'CTR' || metric === 'Conversion rate') return formatPercent(value);
  if (metric === 'CPC') return formatINRPrecise(value);
  return formatINR(value);
}

export function AlertsPanel({ alerts, campaigns, alertStates, onSetStatus, notes, onAddNote }: Props) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const campaignName = (id: string) => campaigns.find((c) => c.id === id)?.name ?? id;

  if (alerts.length === 0) {
    return <p className="empty">No anomalies detected in the current data.</p>;
  }

  return (
    <section aria-label="Anomaly alerts" className="alert-list">
      {alerts.map((alert) => {
        const status = alertStates[alert.id] ?? 'open';
        return (
          <article key={alert.id} className={`alert-card severity-${alert.severity}`}>
            <header>
              <h3>{alert.title}</h3>
              <span className="badge">{alert.severity}</span>
              <span className="badge badge-status">{status}</span>
            </header>
            <p className="muted">{campaignName(alert.campaignId)}</p>
            <p>
              {alert.metric}: <strong>{formatMetric(alert.metric, alert.observed)}</strong> observed vs{' '}
              {formatMetric(alert.metric, alert.expected)} expected ({formatChange(alert.change)} vs baseline)
            </p>
            <p><strong>Likely cause:</strong> {alert.likelyCause}</p>
            <p><strong>Suggested action:</strong> {alert.suggestedAction}</p>
            <div className="button-row">
              <button type="button" onClick={() => onSetStatus(alert.id, 'acknowledged')}>Acknowledge</button>
              <button type="button" onClick={() => onSetStatus(alert.id, 'resolved')}>Resolve</button>
              <button type="button" onClick={() => onSetStatus(alert.id, 'open')}>Reopen</button>
            </div>
            <ul>
              {(notes[alert.id] ?? []).map((note, i) => <li key={`${note}-${i}`}>{note}</li>)}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const draft = (drafts[alert.id] ?? '').trim();
                if (draft) {
                  onAddNote(alert.id, draft);
                  setDrafts((d) => ({ ...d, [alert.id]: '' }));
                }
              }}
            >
              <label>
                Add a note
                <input
                  value={drafts[alert.id] ?? ''}
                  onChange={(e) => setDrafts((d) => ({ ...d, [alert.id]: e.target.value }))}
                  placeholder="What did you check or change?"
                />
              </label>
              <button type="submit">Save note</button>
            </form>
          </article>
        );
      })}
    </section>
  );
}
