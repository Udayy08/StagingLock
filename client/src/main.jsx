import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import './styles.css';

function LockIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <LockIcon size={16} />
          </span>
          <span>StagingLock</span>
        </Link>
        <nav aria-label="Main navigation">
          <NavLink to="/" end>Overview</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/history">History</NavLink>
          <Link to="/dashboard" className="nav-cta">
            <span>Open Dashboard</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 7l5 5m0 0-5 5m5-5H6" />
            </svg>
          </Link>
        </nav>
      </div>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/history" element={<History />} />
        <Route
          path="*"
          element={
            <div className="page-container">
              <div className="empty-state">
                <p>Page not found.</p>
                <Link to="/" className="btn btn-primary">Go home</Link>
              </div>
            </div>
          }
        />
      </Routes>
    </main>
  </BrowserRouter>
);
