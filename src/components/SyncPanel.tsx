import { useState } from 'react';
import { CSV_HEADER, SAMPLE_CSV } from '../lib/csv';
import type { SyncLog } from '../lib/types';

interface Props {
  syncLogs: SyncLog[];
  onSyncNow: () => void;
  onImportCsv: (text: string) => string[];
  onResetDemo: () => void;
}

export function SyncPanel({ syncLogs, onSyncNow, onImportCsv, onResetDemo }: Props) {
  const [csvText, setCsvText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState('');

  const runImport = (text: string) => {
    const result = onImportCsv(text);
    setErrors(result);
    setMessage(result.length === 0 ? 'Import complete. Dashboard data updated.' : 'Import finished with errors below. Valid rows were imported.');
  };

  return (
    <section aria-label="API sync and CSV import" className="panel-stack">
      <article className="panel">
        <h3>Simulated API sync</h3>
        <p>
          In production this would call an ads reporting API, validate the payload, and upsert daily
          metrics. Here it simulates that ingestion run and records it in the sync log.
        </p>
        <button type="button" onClick={onSyncNow}>Sync now</button>
        <h4>Sync log</h4>
        {syncLogs.length === 0 ? (
          <p className="muted">No sync runs yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">Time</th><th scope="col">Source</th><th scope="col">Records</th><th scope="col">Status</th><th scope="col">Duration</th></tr>
              </thead>
              <tbody>
                {syncLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.timestamp).toLocaleString('en-IN')}</td>
                    <td>{log.source}</td>
                    <td>{log.recordsProcessed.toLocaleString('en-IN')}</td>
                    <td>{log.status}</td>
                    <td>{log.durationMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      <article className="panel">
        <h3>CSV import</h3>
        <p>Expected header: <code>{CSV_HEADER}</code></p>
        <p className="muted">
          Rows are validated line by line: unknown campaigns, bad dates, negative values and
          clicks greater than impressions are rejected with reasons; valid rows still import.
        </p>
        <label>
          Paste CSV
          <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} rows={8} />
        </label>
        <div className="button-row">
          <button type="button" onClick={() => runImport(csvText)} disabled={!csvText.trim()}>Import pasted CSV</button>
          <button type="button" onClick={() => { setCsvText(SAMPLE_CSV); runImport(SAMPLE_CSV); }}>
            Try sample CSV (contains 2 bad rows on purpose)
          </button>
          <label className="file-label">
            Upload CSV file
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) runImport(await file.text());
              }}
            />
          </label>
        </div>
        {message && <p role="status">{message}</p>}
        {errors.length > 0 && (
          <ul className="error-list" aria-label="Import errors">
            {errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        )}
      </article>

      <article className="panel">
        <h3>Demo reset</h3>
        <p>Clear imported rows, alert states, notes and sync logs, and restore the seeded demo dataset.</p>
        <button type="button" onClick={onResetDemo}>Reset demo data</button>
      </article>
    </section>
  );
}
