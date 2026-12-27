import { useCallback, useEffect, useState } from 'react';
import { api, fmt } from '../api';

const empty = { environment: '', person: '', branch: '', start: '', end: '' };

export default function Dashboard() {
  const [envs, setEnvs] = useState(null);
  const [form, setForm] = useState(empty);
  const [env, setEnv] = useState({ name: '', url: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => api('/environments').then(setEnvs).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  async function run(action, done) {
    setError(''); setMessage('');
    try { await action(); setMessage(done); await load(); return true; }
    catch (e) { setError(e.message); return false; }
  }

  async function book(e) {
    e.preventDefault();
    const body = { ...form, start: new Date(form.start).toISOString(), end: new Date(form.end).toISOString() };
    if (await run(() => api('/bookings', 'POST', body), 'Environment booked')) setForm(empty);
  }

  async function addEnv(e) {
    e.preventDefault();
    if (await run(() => api('/environments', 'POST', env), 'Environment added')) setEnv({ name: '', url: '' });
  }

  const field = (key, label, props) => (
    <label>{label}<input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} /></label>
  );
  const row = (b, action) => (
    <div className="row" key={b._id}>
      <span><strong>{b.person}</strong> on <code>{b.branch}</code><br />{fmt(b.start)} to {fmt(b.end)}</span>
      <button onClick={() => window.confirm(`${action} this booking?`) && run(() => api(`/bookings/${b._id}/release`, 'PATCH'), 'Booking updated')}>{action}</button>
    </div>
  );

  return (
    <>
      <h1>Environments</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      {envs && <p>{envs.filter((e) => !e.current).length} free, {envs.filter((e) => e.current).length} in use</p>}
      {!envs && !error && <p>Loading…</p>}
      {envs?.length === 0 && <p>No environments yet. Add your first one below.</p>}
      <div className="grid">
        {envs?.map((e) => (
          <article key={e._id} className={e.current ? 'busy' : 'free'}>
            <h2>{e.name} <small>{e.current ? 'In use' : 'Free'}</small></h2>
            {e.url && <p>{e.url}</p>}
            {e.current && row(e.current, 'Release')}
            {e.next.length > 0 && <h3>Upcoming</h3>}
            {e.next.map((b) => row(b, 'Cancel'))}
            <button className="link" onClick={() => window.confirm(`Delete ${e.name} and its history?`) && run(() => api(`/environments/${e._id}`, 'DELETE'), 'Environment deleted')}>Delete environment</button>
          </article>
        ))}
      </div>

      <form onSubmit={book}>
        <h2>Book an environment</h2>
        <label>Environment
          <select required value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })}>
            <option value="">Choose one</option>
            {envs?.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
          </select>
        </label>
        {field('person', 'Your name', { maxLength: 40 })}
        {field('branch', 'Branch', { maxLength: 80 })}
        {field('start', 'Start (:00 or :30)', { type: 'datetime-local' })}
        {field('end', 'End (:00 or :30)', { type: 'datetime-local' })}
        <button className="button">Book</button>
      </form>

      <form onSubmit={addEnv}>
        <h2>Add environment</h2>
        <label>Name<input required maxLength={40} value={env.name} onChange={(e) => setEnv({ ...env, name: e.target.value })} /></label>
        <label>URL (optional)<input maxLength={200} value={env.url} onChange={(e) => setEnv({ ...env, url: e.target.value })} /></label>
        <button className="button">Add</button>
      </form>
    </>
  );
}
