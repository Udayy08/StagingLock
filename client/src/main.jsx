import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <header><Link to="/" className="brand">StagingLock</Link>
      <nav><NavLink to="/dashboard">Dashboard</NavLink><NavLink to="/history">History</NavLink></nav>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/history" element={<History />} />
        <Route path="*" element={<p>Page not found. <Link to="/">Go home</Link></p>} />
      </Routes>
    </main>
  </BrowserRouter>
);
