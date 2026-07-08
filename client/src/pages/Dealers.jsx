import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
const fmtD = n => '$' + Math.abs(Number(n)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function DealersPage() {
  const navigate = useNavigate();
  const [dealers, setDealers] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', account_number: '', accrual_rate: '1.00', coop_pct: '2.00' });
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const load = () => api.get('/dealers').then(setDealers);
  useEffect(() => { load(); }, []);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const totals = dealers.reduce((acc, d) => ({
    pts: acc.pts + Number(d.points_balance),
    coop: acc.coop + Number(d.coop_balance),
    sales: acc.sales + Number(d.total_sales),
  }), { pts: 0, coop: 0, sales: 0 });

  const filtered = dealers.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.account_number.toLowerCase().includes(search.toLowerCase())
  );

  const save = async () => {
    setError('');
    try {
      await api.post('/dealers', { ...form, accrual_rate: parseFloat(form.accrual_rate), coop_pct: parseFloat(form.coop_pct) });
      setShowAdd(false);
      setForm({ name: '', account_number: '', accrual_rate: '1.00', coop_pct: '2.00' });
      load();
    } catch (e) { setError(e.message); }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 500 }}>Dealers</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search dealers…" style={{ width: 200 }} />
          <button className="primary" onClick={() => setShowAdd(true)}><i className="ti ti-plus" /> Add dealer</button>
        </div>
      </div>

      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card"><div className="stat-label">Dealers</div><div className="stat-value">{dealers.length}</div></div>
        <div className="stat-card"><div className="stat-label">Total sales</div><div className="stat-value accent">{fmtD(totals.sales)}</div></div>
        <div className="stat-card"><div className="stat-label">Points outstanding</div><div className="stat-value">{fmt(totals.pts)}</div></div>
        <div className="stat-card"><div className="stat-label">Coop outstanding</div><div className="stat-value success">{fmtD(totals.coop)}</div></div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table>
          <thead>
            <tr>
              <th>Dealer</th><th>Account</th><th>Rate</th>
              <th style={{ textAlign: 'right' }}>Total sales</th>
              <th style={{ textAlign: 'right' }}>Points balance</th>
              <th style={{ textAlign: 'right' }}>Coop balance</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(d => (
              <tr key={d.id} className="clickable" onClick={() => navigate(`/dealers/${d.id}`)}>
                <td style={{ fontWeight: 500 }}>{d.name}</td>
                <td style={{ color: 'var(--text-secondary)' }}>{d.account_number}</td>
                <td>{d.accrual_rate} pts/$</td>
                <td style={{ textAlign: 'right' }}>{fmtD(d.total_sales)}</td>
                <td style={{ textAlign: 'right', fontWeight: 500 }}>{fmt(d.points_balance)}</td>
                <td style={{ textAlign: 'right', color: 'var(--success)' }}>{fmtD(d.coop_balance)}</td>
              </tr>
            ))}
            {!filtered.length && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                {dealers.length ? 'No dealers match your search.' : 'No dealers yet. Add one to get started.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: 380, padding: '1.5rem' }}>
            <h2 style={{ fontSize: 16, fontWeight: 500, marginBottom: 16 }}>Add dealer</h2>
            {[
              { label: 'Dealer name', key: 'name', placeholder: 'Acme HVAC Supply' },
              { label: 'Account number', key: 'account_number', placeholder: 'AC-1001' },
              { label: 'Accrual rate (pts per $1)', key: 'accrual_rate', placeholder: '1.00', type: 'number', step: '0.01' },
              { label: 'Coop % of sales', key: 'coop_pct', placeholder: '2.00', type: 'number', step: '0.01' },
            ].map(({ label, key, placeholder, type = 'text', step }) => (
              <div key={key} style={{ marginBottom: 12 }}>
                <label>{label}</label>
                <input type={type} step={step} value={form[key]} onChange={set(key)} placeholder={placeholder} />
              </div>
            ))}
            {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 10 }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
              <button onClick={() => { setShowAdd(false); setError(''); }}>Cancel</button>
              <button className="primary" onClick={save}>Save dealer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
