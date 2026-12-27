import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, fmt } from '../api';
import Dialog from '../components/Dialog';

const DURATION_OPTIONS = Array.from({ length: 16 }, (_, i) => {
  const minutes = (i + 1) * 30;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  let label;
  if (hrs === 0) label = `${mins} min`;
  else if (mins === 0) label = hrs === 1 ? '1 hour' : `${hrs} hours`;
  else label = `${hrs} hr ${mins} min`;
  return { value: String(minutes), label };
});

function toLocalDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildDateTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, m] = timeStr.split(':').map(Number);
  if ([y, mo, d, h, m].some(Number.isNaN)) return null;
  return new Date(y, mo - 1, d, h, m, 0, 0);
}

function getAvailableTimes(dateStr, nowMs) {
  if (!dateStr) return [];
  const slots = [];
  for (let h = 0; h < 24; h += 1) {
    for (const m of [0, 30]) {
      const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const dt = buildDateTime(dateStr, value);
      if (dt && dt.getTime() > nowMs) {
        slots.push({
          value,
          label: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    }
  }
  return slots;
}

function initialForm() {
  const now = new Date();
  let date = toLocalDateStr(now);
  let times = getAvailableTimes(date, now.getTime());
  if (times.length === 0) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    date = toLocalDateStr(tomorrow);
    times = getAvailableTimes(date, now.getTime());
  }
  return {
    environment: '',
    person: '',
    branch: '',
    date,
    time: times[0]?.value || '',
    duration: '60',
  };
}

export default function Dashboard() {
  const [envs, setEnvs] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [form, setForm] = useState(initialForm);
  const [env, setEnv] = useState({ name: '', url: '' });
  const [dialog, setDialog] = useState({ open: false });

  const closeDialog = useCallback(() => setDialog({ open: false }), []);
  const showSuccess = useCallback((title, message) => {
    setDialog({ open: true, variant: 'success', title, message });
  }, []);
  const showError = useCallback((title, message) => {
    setDialog({ open: true, variant: 'error', title, message });
  }, []);

  const load = useCallback(
    () =>
      api('/environments')
        .then(setEnvs)
        .catch((e) => showError('Could not load environments', e.message)),
    [showError]
  );

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      setNowMs(Date.now());
      load();
    }, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const minDate = useMemo(() => toLocalDateStr(new Date(nowMs)), [nowMs]);
  const availableTimes = useMemo(() => getAvailableTimes(form.date, nowMs), [form.date, nowMs]);

  useEffect(() => {
    if (availableTimes.length === 0) {
      if (form.time !== '') setForm((prev) => ({ ...prev, time: '' }));
      return;
    }
    if (!availableTimes.some((t) => t.value === form.time)) {
      setForm((prev) => ({ ...prev, time: availableTimes[0].value }));
    }
  }, [availableTimes, form.time]);

  const computedRange = useMemo(() => {
    const start = buildDateTime(form.date, form.time);
    if (!start) return null;
    const end = new Date(start.getTime() + Number(form.duration) * 60 * 1000);
    return { start, end };
  }, [form.date, form.time, form.duration]);

  async function run(action, successTitle, successMessage, errorTitle = 'Action failed') {
    try {
      await action();
      await load();
      showSuccess(successTitle, successMessage);
      return true;
    } catch (e) {
      showError(errorTitle, e.message);
      return false;
    }
  }

  async function book(e) {
    e.preventDefault();
    if (!computedRange) {
      showError('Invalid time', 'Please choose a valid future date and start time.');
      return;
    }
    const body = {
      environment: form.environment,
      person: form.person,
      branch: form.branch,
      start: computedRange.start.toISOString(),
      end: computedRange.end.toISOString(),
    };
    const ok = await run(
      () => api('/bookings', 'POST', body),
      'Environment booked',
      `Booked from ${fmt(computedRange.start)} to ${fmt(computedRange.end)}.`,
      'Booking failed'
    );
    if (ok) {
      setNowMs(Date.now());
      setForm(initialForm());
    }
  }

  async function addEnv(e) {
    e.preventDefault();
    const ok = await run(
      () => api('/environments', 'POST', env),
      'Environment added',
      `${env.name} is ready to be booked.`,
      'Could not add environment'
    );
    if (ok) setEnv({ name: '', url: '' });
  }

  function confirmBookingAction(b, action) {
    const isRelease = action === 'Release';
    setDialog({
      open: true,
      variant: 'danger',
      title: isRelease ? 'Release environment?' : 'Cancel booking?',
      message: isRelease
        ? `Release ${b.person}'s booking on "${b.branch}" now? Unused future slots will be freed immediately.`
        : `Cancel ${b.person}'s booking on "${b.branch}" (${fmt(b.start)} to ${fmt(b.end)})?`,
      confirmLabel: isRelease ? 'Release' : 'Cancel booking',
      cancelLabel: 'Keep booking',
      onConfirm: () => {
        closeDialog();
        run(
          () => api(`/bookings/${b._id}/release`, 'PATCH'),
          isRelease ? 'Environment released' : 'Booking cancelled',
          isRelease
            ? 'The environment is now free for the team.'
            : 'The reserved time slot has been freed.',
          isRelease ? 'Release failed' : 'Cancel failed'
        );
      },
    });
  }

  function confirmDeleteEnv(e) {
    setDialog({
      open: true,
      variant: 'danger',
      title: `Delete ${e.name}?`,
      message: `This will permanently delete "${e.name}" and its past booking history.`,
      confirmLabel: 'Delete environment',
      cancelLabel: 'Keep',
      onConfirm: () => {
        closeDialog();
        run(
          () => api(`/environments/${e._id}`, 'DELETE'),
          'Environment deleted',
          `"${e.name}" was removed.`,
          'Delete failed'
        );
      },
    });
  }

  const row = (b, action) => (
    <div className="row" key={b._id}>
      <span>
        <strong>{b.person}</strong> on <code>{b.branch}</code>
        <br />
        <span className="muted">{fmt(b.start)} – {fmt(b.end)}</span>
      </span>
      <button type="button" className="btn-secondary btn-sm" onClick={() => confirmBookingAction(b, action)}>
        {action}
      </button>
    </div>
  );

  const freeCount = envs?.filter((e) => !e.current).length ?? 0;
  const busyCount = envs?.filter((e) => e.current).length ?? 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Environments</h1>
          {envs && (
            <p className="summary">
              <span className="badge badge-free">{freeCount} Free</span>
              <span className="badge badge-busy">{busyCount} In use</span>
            </p>
          )}
        </div>
      </div>

      <div className="dashboard-layout">
        <section className="dashboard-envs" aria-label="Environments list">
          {!envs && <p className="muted">Loading environments…</p>}
          {envs?.length === 0 && (
            <div className="empty-card">
              <p>No environments yet. Add your first one using the form on the right.</p>
            </div>
          )}
          <div className="grid">
            {envs?.map((e) => (
              <article key={e._id} className={e.current ? 'busy' : 'free'}>
                <div className="card-head">
                  <h2>{e.name}</h2>
                  <span className={`badge ${e.current ? 'badge-busy' : 'badge-free'}`}>
                    {e.current ? 'In use' : 'Free'}
                  </span>
                </div>
                {e.url && <p className="env-url">{e.url}</p>}
                {e.current && row(e.current, 'Release')}
                {e.next.length > 0 && <h3>Upcoming</h3>}
                {e.next.map((b) => row(b, 'Cancel'))}
                <div className="card-foot">
                  <button type="button" className="link link-danger" onClick={() => confirmDeleteEnv(e)}>
                    Delete environment
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="dashboard-forms" aria-label="Booking and environment forms">
          <form onSubmit={book}>
            <h2>Book an environment</h2>
            <label>
              Environment
              <select
                required
                value={form.environment}
                onChange={(e) => setForm({ ...form, environment: e.target.value })}
              >
                <option value="">Choose one</option>
                {envs?.map((e) => (
                  <option key={e._id} value={e._id}>{e.name}</option>
                ))}
              </select>
            </label>
            <label>
              Your name
              <input
                required
                maxLength={40}
                value={form.person}
                onChange={(e) => setForm({ ...form, person: e.target.value })}
              />
            </label>
            <label>
              Branch
              <input
                required
                maxLength={80}
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
              />
            </label>
            <label>
              Date
              <input
                type="date"
                required
                min={minDate}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>
            <div className="form-row">
              <label>
                Start time
                <select
                  required
                  value={form.time}
                  disabled={availableTimes.length === 0}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                >
                  {availableTimes.length === 0 ? (
                    <option value="">No times left today</option>
                  ) : (
                    availableTimes.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))
                  )}
                </select>
              </label>
              <label>
                Duration
                <select
                  required
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </label>
            </div>
            {computedRange && (
              <p className="slot-preview">
                Ends {fmt(computedRange.end)}
              </p>
            )}
            <button className="button" disabled={availableTimes.length === 0}>
              Book environment
            </button>
          </form>

          <form onSubmit={addEnv}>
            <h2>Add environment</h2>
            <label>
              Name
              <input
                required
                maxLength={40}
                placeholder="e.g. staging-1"
                value={env.name}
                onChange={(e) => setEnv({ ...env, name: e.target.value })}
              />
            </label>
            <label>
              URL (optional)
              <input
                maxLength={200}
                placeholder="https://staging-1.example.com"
                value={env.url}
                onChange={(e) => setEnv({ ...env, url: e.target.value })}
              />
            </label>
            <button className="button">Add environment</button>
          </form>
        </aside>
      </div>

      <Dialog
        open={dialog.open}
        variant={dialog.variant}
        title={dialog.title}
        message={dialog.message}
        confirmLabel={dialog.confirmLabel}
        cancelLabel={dialog.cancelLabel}
        onConfirm={dialog.onConfirm}
        onClose={closeDialog}
      />
    </>
  );
}
