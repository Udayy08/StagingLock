import { useCallback, useEffect, useState } from 'react';
import { api, fmt } from '../api';
import Dialog from '../components/Dialog';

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
    return `${b.environment?.name || ''} ${b.person} ${b.branch} ${status}`.toLowerCase().includes(q);
  });

  return (
    <>
      <h1>Booking history</h1>
      <input
        className="search-input"
        aria-label="Search history"
        placeholder="Search name, branch, environment or status"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {!items && !error && <p className="muted">Loading history…</p>}
      {shown?.length === 0 && <p className="muted">No bookings found.</p>}
      {shown?.length > 0 && (
        <div className="scroll">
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
                    <td>{b.environment?.name}</td>
                    <td>{b.person}</td>
                    <td><code>{b.branch}</code></td>
                    <td>{fmt(b.start)}</td>
                    <td>{fmt(b.end)}</td>
                    <td>
                      <span className={`badge ${status.className}`}>{status.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={Boolean(error)}
        variant="error"
        title="Could not load history"
        message={error}
        onClose={closeError}
      />
    </>
  );
}
