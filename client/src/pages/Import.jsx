import { useState, useRef } from 'react';
import { api } from '../lib/api';

export default function ImportPage() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef();

  const handleFile = async file => {
    if (!file) return;
    setError(''); setResult(null); setLoading(true);
    try {
      const data = await api.upload('/import', file);
      setResult(data);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const onDrop = e => {
    e.preventDefault(); setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <h1 style={{ fontSize: 20, fontWeight: 500, marginBottom: 6 }}>Import sales data</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 20 }}>
        Upload a CSV or Excel file. Points and coop are calculated automatically using each dealer's configured rates.
      </p>

      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current.click()}
        style={{
          border: `1.5px dashed ${dragging ? 'var(--accent)' : 'var(--border-strong)'}`,
          borderRadius: 12, padding: 40, textAlign: 'center', cursor: 'pointer',
          background: dragging ? 'var(--accent-bg)' : 'transparent', marginBottom: 20,
          transition: 'all .15s',
        }}
      >
        <i className="ti ti-cloud-upload" style={{ fontSize: 36, color: 'var(--text-muted)', display: 'block', marginBottom: 10 }} />
        <p style={{ fontWeight: 500 }}>{loading ? 'Processing…' : 'Drop file here or click to browse'}</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>CSV, XLSX, or XLS — max 10 MB</p>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <p style={{ fontWeight: 500, fontSize: 13, marginBottom: 10 }}>Required column headers</p>
        <table>
          <thead><tr><th>Column</th><th>Example</th><th>Notes</th></tr></thead>
          <tbody>
            {[
              ['dealer_account', 'AC-1001', 'Must match an existing account number'],
              ['date', '2025-04-01', 'YYYY-MM-DD format recommended'],
              ['sales_amount', '42000', 'Dollar amount (no $ sign needed)'],
              ['description', 'Apr sales', 'Optional — defaults to "Sales import"'],
            ].map(([col, ex, note]) => (
              <tr key={col}>
                <td><code style={{ fontFamily: 'monospace', fontSize: 12 }}>{col}</code></td>
                <td style={{ color: 'var(--text-secondary)' }}>{ex}</td>
                <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '10px 14px', borderRadius: 'var(--radius)', marginBottom: 16, fontSize: 13 }}>{error}</div>}

      {result && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '10px 16px', borderBottom: '0.5px solid var(--border)', display: 'flex', gap: 16, alignItems: 'center' }}>
            <span style={{ fontWeight: 500, fontSize: 13 }}>Import complete</span>
            <span className="badge success">{result.imported} imported</span>
            {result.skipped > 0 && <span className="badge warning">{result.skipped} skipped</span>}
          </div>
          <div style={{ padding: '12px 16px', maxHeight: 360, overflow: 'auto' }}>
            {result.log.map((entry, i) => (
              <div key={i} style={{ fontSize: 12, lineHeight: 1.8, color: entry.status === 'imported' ? 'var(--success)' : 'var(--danger)' }}>
                {entry.status === 'imported'
                  ? `✓ ${entry.dealer} — $${Number(entry.sales).toLocaleString()} sales → ${Math.round(entry.points).toLocaleString()} pts, $${Number(entry.coop).toFixed(2)} coop`
                  : `✗ Skipped: ${entry.reason} (account: "${entry.row?.dealer_account || '?'}")`
                }
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
