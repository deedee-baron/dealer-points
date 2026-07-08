import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
const fmtD = n => {
  const val = Number(n);
  const abs = Math.abs(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (val < 0 ? '-$' : '$') + abs;
};
const fmtPts = n => {
  const val = Number(n);
  return (val >= 0 ? '+' : '') + fmt(val);
};

export default function DealerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dealer, setDealer] = useState(null);
  const [txns, setTxns] = useState([]);
  const [showRedeem, setShowRedeem] = useState(false);
  const [redeem, setRedeem] = useState({ points: '', coop_amount: '', description: '', date: new Date().toISOString().slice(0, 10) });
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const load = async () => {
    const [d, t] = await Promise.all([api.get(`/dealers/${id}`), api.get(`/transactions/dealer/${id}`)]);
    setDealer(d); setTxns(t);
  };
  useEffect(() => { load(); }, [id]);

  const balances = txns.reduce((acc, t) => ({
    pts: acc.pts + Number(t.points),
    coop: acc.coop + Number(t.coop_amount),
    sales: acc.sales + (t.type === 'earn' ? Number(t.sales_amount) : 0),
  }), { pts: 0, coop: 0, sales: 0 });

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const downloadStatement = () => {
    api.download(`/transactions/statement/${id}`, `${dealer.account_number}_statement_${new Date().toISOString().slice(0, 10)}.csv`);
    showToast('Statement downloaded');
  };

  const saveRedeem = async () => {
    setError('');
    if (!redeem.points) return setError('Enter points to redeem');
    try {
      await api.post('/transactions/redeem', { dealer_id: id, ...redeem, points: parseFloat(redeem.points), coop_amount: parseFloat(redeem.coop_amount || 0) });
      setShowRedeem(false);
      setRedeem({ points: '', coop_amount: '', description: '', date: new Date().toISOString().slice(0, 10) });
      load();
      showToast('Redemption recorded');
    } catch (e) { setError(e.message); }
  };

  if (!dealer) return <div style={{ color: 'var(--text-muted)', padding: 40 }}>Loading…</div>;

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={() => navigate('/dealers')} style={{ padding: '6px 10px' }}><i className="ti ti-arrow-left" /></button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 20, fontWeight: 500 }}>{dealer.name}</h1>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{dealer.account_number} · {dealer.accrual_rate} pts/$1 · {dealer.coop_pct}% coop</span>
        </div>
        <button onClick={() => setShowRedeem(true)}><i className="ti ti-minus" /> Record redemption</button>
        <button className="primary" onClick={downloadStatement}><i className="ti ti-download" /> Download statement</button>
      </div>

      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card"><div className="stat-label">Total sales</div><div className="stat-value accent">{fmtD(balances.sales)}</div></div>
        <div className="stat-card"><div className="stat-label">Points balance</div><div className="stat-value">{fmt(balances.pts)}</div></div>
        <div className="stat-card"><div className="stat-label">Coop balance</div><div className="stat-value success">{fmtD(balances.coop)}</div></div>
        <div className="stat-card"><div className="stat-label">Transactions</div><div className="stat-value">{txns.length}</div></div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '10px 14px', borderBottom: '0.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 500, fontSize: 13 }}>Transaction history</span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Most recent first</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th><th>Description</th>
              <th style={{ textAlign: 'right' }}>Sales</th>
              <th style={{ textAlign: 'right' }}>Points</th>
              <th style={{ textAlign: 'right' }}>Coop</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            {txns.map(t => (
              <tr key={t.id}>
                <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{new Date(t.date).toLocaleDateString()}</td>
                <td>{t.description}</td>
                <td style={{ textAlign: 'right' }}>{t.sales_amount > 0 ? fmtD(t.sales_amount) : '—'}</td>
                <td style={{ textAlign: 'right', color: Number(t.points) >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 500 }}>
                  {fmtPts(t.points)}
                </td>
                <td style={{ textAlign: 'right', color: Number(t.coop_amount) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                  {fmtD(t.coop_amount)}
                </td>
                <td><span className={`badge ${t.type === 'earn' ? 'success' : 'danger'}`}>{t.type}</span></td>
              </tr>
            ))}
            {!txns.length && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No transactions yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showRedeem && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: 360, padding: '1.5rem' }}>
            <h2 style={{ fontSize: 16, fontWeight: 500, marginBottom: 16 }}>Record redemption</h2>
            {[
              { label: 'Date', key: 'date', type: 'date' },
              { label: 'Points redeemed', key: 'points', type: 'number', placeholder: '500' },
              { label: 'Coop amount used ($)', key: 'coop_amount', type: 'number', step: '0.01', placeholder: '0.00' },
              { label: 'Note / reference', key: 'description', placeholder: 'Invoice #1234' },
            ].map(({ label, key, type = 'text', placeholder, step }) => (
              <div key={key} style={{ marginBottom: 12 }}>
                <label>{label}</label>
                <input type={type} step={step} value={redeem[key]} onChange={e => setRedeem(r => ({ ...r, [key]: e.target.value }))} placeholder={placeholder} />
              </div>
            ))}
            {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 10 }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
              <button onClick={() => { setShowRedeem(false); setError(''); }}>Cancel</button>
              <button className="primary" onClick={saveRedeem}>Save redemption</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
