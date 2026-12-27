import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import './styles.css';

function LockIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand">
          <LockIcon />
          <span>StagingLock</span>
        </Link>
        <nav aria-label="Main navigation">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/history">History</NavLink>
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
            <div className="empty-state">
              <p>Page not found.</p>
              <Link to="/" className="btn btn-primary">Go home</Link>
            </div>
          }
        />
      </Routes>
    </main>
  </BrowserRouter>
);
