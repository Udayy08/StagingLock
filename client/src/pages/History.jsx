import { useEffect, useState } from 'react';
import { api, fmt } from '../api';

export default function History() {
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { api('/bookings').then(setItems).catch((e) => setError(e.message)); }, []);

  const shown = items?.filter((b) => `${b.environment?.name} ${b.person} ${b.branch}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <h1>Booking history</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <input aria-label="Search history" placeholder="Search name, branch or environment" value={query} onChange={(e) => setQuery(e.target.value)} />
      {!items && !error && <p>Loading…</p>}
      {shown?.length === 0 && <p>No bookings found.</p>}
      {shown?.length > 0 && (
        <div className="scroll"><table>
          <thead><tr><th>Environment</th><th>Person</th><th>Branch</th><th>Start</th><th>End</th></tr></thead>
          <tbody>{shown.map((b) => (
            <tr key={b._id}><td>{b.environment?.name}</td><td>{b.person}</td><td>{b.branch}</td><td>{fmt(b.start)}</td><td>{fmt(b.end)}{b.releasedAt && ' (released early)'}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
