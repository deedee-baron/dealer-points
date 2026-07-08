import { BrowserRouter, Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import LoginPage from './pages/Login';
import DealersPage from './pages/Dealers';
import DealerDetailPage from './pages/DealerDetail';
import ImportPage from './pages/Import';
import './index.css';

function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <nav style={{ width: 220, background: 'var(--surface)', borderRight: '0.5px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '16px 8px' }}>
        <div style={{ padding: '0 8px 16px', borderBottom: '0.5px solid var(--border)', marginBottom: 8 }}>
          <div style={{ fontWeight: 500, fontSize: 15 }}>
            <i className="ti ti-chart-bar" style={{ marginRight: 6 }} />Dealer Points
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Points & Coop Manager</div>
        </div>

        {[
          { to: '/dealers', icon: 'ti-building-store', label: 'Dealers' },
          { to: '/import',  icon: 'ti-upload',         label: 'Import sales' },
        ].map(({ to, icon, label }) => (
          <NavLink key={to} to={to} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
            borderRadius: 'var(--radius)', fontSize: 13, color: isActive ? 'var(--accent)' : 'var(--text)',
            background: isActive ? 'var(--accent-bg)' : 'transparent', marginBottom: 2,
          })}>
            <i className={`ti ${icon}`} /> {label}
          </NavLink>
        ))}

        <div style={{ marginTop: 'auto', padding: '12px 10px 0', borderTop: '0.5px solid var(--border)' }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>{user?.name}</div>
          <button onClick={handleLogout} style={{ width: '100%', fontSize: 12, justifyContent: 'center' }}>
            <i className="ti ti-logout" /> Sign out
          </button>
        </div>
      </nav>
      <main style={{ flex: 1, overflow: 'auto', padding: 24 }}>{children}</main>
    </div>
  );
}

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Loading…</div>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={
            <PrivateRoute>
              <Layout>
                <Routes>
                  <Route path="/dealers" element={<DealersPage />} />
                  <Route path="/dealers/:id" element={<DealerDetailPage />} />
                  <Route path="/import" element={<ImportPage />} />
                  <Route path="*" element={<Navigate to="/dealers" replace />} />
                </Routes>
              </Layout>
            </PrivateRoute>
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
