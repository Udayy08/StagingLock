import { useCallback, useEffect, useState } from 'react';
import { api, fmt } from '../api';
import Modal from '../components/Modal';

const STATUS_FILTERS = ['All', 'Upcoming', 'In use', 'Completed', 'Released early'];

function getStatus(booking, nowMs) {
  if (booking.releasedAt) {
    return { label: 'Released early', className: 'status-released' };
  }
  const startMs = new Date(booking.start).getTime();
  const endMs = new Date(booking.end).getTime();
  if (startMs > nowMs) {
    return { label: 'Upcoming', className: 'status-upcoming' };
  }
  if (endMs > nowMs) {
    return { label: 'In use', className: 'status-in-use' };
  }
  return { label: 'Completed', className: 'status-completed' };
}

export default function History() {
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState('');

  const closeError = useCallback(() => setError(''), []);

  useEffect(() => {
    api('/bookings')
      .then(setItems)
      .catch((e) => setError(e.message));
  }, []);

  const nowMs = Date.now();
  const q = query.trim().toLowerCase();
  const shown = items?.filter((b) => {
    const status = getStatus(b, nowMs).label;
    const matchFilter = filter === 'All' || status === filter;
    const matchQuery =
      !q ||
      `${b.environment?.name || ''} ${b.person} ${b.branch} ${status}`
        .toLowerCase()
        .includes(q);
    return matchFilter && matchQuery;
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Booking history</h1>
          <p className="page-subtitle">Latest 100 reservations across all environments.</p>
        </div>
        <div className="search-wrap">
          <svg
            className="search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            className="search-input"
            aria-label="Search history"
            placeholder="Search name, branch, environment or status"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Status Filter Chips */}
      <div className="filter-chips" role="group" aria-label="Filter bookings by status">
        {STATUS_FILTERS.map((label) => (
          <button
            key={label}
            type="button"
            className={`filter-chip ${filter === label ? 'is-active' : ''}`}
            onClick={() => setFilter(label)}
          >
            {label}
          </button>
        ))}
      </div>

      {!items && !error && (
        <div className="table-card loading-state">Loading booking history…</div>
      )}

      {shown?.length === 0 && (
        <div className="empty-state">
          <p>{items.length === 0 ? 'No bookings recorded yet.' : 'No bookings match your search criteria.'}</p>
        </div>
      )}

      {shown?.length > 0 && (
        <div className="table-card">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Environment</th>
                  <th>Person</th>
                  <th>Branch</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((b) => {
                  const status = getStatus(b, nowMs);
                  return (
                    <tr key={b._id}>
                      <td className="td-strong mono-name">{b.environment?.name}</td>
                      <td>{b.person}</td>
                      <td><span className="chip">{b.branch}</span></td>
                      <td className="td-nowrap">{fmt(b.start)}</td>
                      <td className="td-nowrap">{fmt(b.end)}</td>
                      <td className="td-nowrap">
                        <span className={`badge ${status.className}`}>{status.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(error)} title="Could not load history" onClose={closeError} size="sm">
        <div className="modal-error" role="alert">{error}</div>
        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={closeError}>OK</button>
        </div>
      </Modal>
    </div>
  );
}
