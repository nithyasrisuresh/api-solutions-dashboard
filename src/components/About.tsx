export function About() {
  return (
    <section aria-label="About and architecture" className="panel-stack">
      <article className="panel">
        <h3>What this is</h3>
        <p>
          A portfolio demo of the kind of tool a solutions engineer builds for advertisers: ingest
          campaign performance data, turn it into clear KPIs, detect problems automatically, and
          suggest the next action. All advertisers, campaigns and numbers are seeded demo data in
          INR. This app is not connected to Google Ads and contains no real client data.
        </p>
      </article>

      <article className="panel">
        <h3>Architecture</h3>
        <ol className="flow" aria-label="Data flow">
          <li><strong>API source</strong><span>Ads reporting API (simulated here) or CSV upload</span></li>
          <li><strong>Ingestion &amp; validation</strong><span>Schema checks, line-level errors, upsert by date + campaign</span></li>
          <li><strong>Database</strong><span>Daily metrics table (seeded demo data + localStorage in this demo)</span></li>
          <li><strong>Analytics layer</strong><span>Derived metrics and rule-based anomaly detection</span></li>
          <li><strong>Dashboard</strong><span>KPIs, explorer, alerts, notes and sync log</span></li>
        </ol>
      </article>

      <article className="panel">
        <h3>Data dictionary</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Field</th><th scope="col">Meaning</th></tr></thead>
            <tbody>
              <tr><td>spend</td><td>Cost for the day, in INR</td></tr>
              <tr><td>impressions</td><td>Times ads were shown</td></tr>
              <tr><td>clicks</td><td>Clicks on ads (must be ≤ impressions)</td></tr>
              <tr><td>conversions</td><td>Tracked valuable actions (purchase, install, lead)</td></tr>
              <tr><td>revenue</td><td>Attributed revenue for the day, in INR</td></tr>
              <tr><td>CTR</td><td>clicks ÷ impressions</td></tr>
              <tr><td>CPC</td><td>spend ÷ clicks</td></tr>
              <tr><td>CPA</td><td>spend ÷ conversions</td></tr>
              <tr><td>ROAS</td><td>revenue ÷ spend</td></tr>
              <tr><td>Conversion rate</td><td>conversions ÷ clicks</td></tr>
            </tbody>
          </table>
        </div>
      </article>

      <article className="panel">
        <h3>Anomaly rules</h3>
        <p>Each campaign is compared with its own previous 28-day baseline using the most recent 7 days:</p>
        <ul>
          <li><strong>CTR drop:</strong> CTR at least 40% below baseline.</li>
          <li><strong>CPA spike:</strong> cost per conversion at least 60% above baseline.</li>
          <li><strong>CPC spike:</strong> cost per click at least 50% above baseline.</li>
          <li><strong>Conversion-tracking drop:</strong> conversion rate at least 70% below baseline while clicks hold up — the classic broken-tag pattern.</li>
          <li><strong>Budget-pacing overspend:</strong> average daily spend at least 30% above planned daily budget.</li>
        </ul>
      </article>

      <article className="panel">
        <h3>60-second demo script</h3>
        <ol>
          <li><strong>Overview (15s):</strong> “12 campaigns, 90 days, 1,080 daily records. KPIs compare the last period with the one before, so movement is obvious.”</li>
          <li><strong>Alerts (25s):</strong> “The system flags problems automatically. This conversion-tracking drop is my favourite: clicks held but conversions vanished, which usually means a broken tag, not lost demand — so the suggested action is to verify tracking before touching bids.”</li>
          <li><strong>Explorer (10s):</strong> “I can filter, drill into one campaign, add a note, and export exactly what I filtered.”</li>
          <li><strong>Sync &amp; import (10s):</strong> “Sync simulates API ingestion with a log. CSV import validates every row — watch it reject negative spend and clicks greater than impressions while importing the valid rows.”</li>
        </ol>
      </article>
    </section>
  );
}
