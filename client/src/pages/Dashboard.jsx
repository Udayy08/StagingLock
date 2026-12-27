import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, fmt } from '../api';
import Modal from '../components/Modal';
import Toast from '../components/Toast';

const SLOT_MS = 30 * 60 * 1000;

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
          label: dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        });
      }
    }
  }
  return slots;
}

function createBookingForm(preselectedEnv = '') {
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
    environment: preselectedEnv,
    person: '',
    branch: '',
    date,
    time: times[0]?.value || '',
    duration: '60',
    pin: '',
  };
}

function formatTimeRange(startIso, endIso) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const timeOpts = { hour: 'numeric', minute: '2-digit' };
  const dateOpts = { day: 'numeric', month: 'short' };
  const startTime = start.toLocaleTimeString([], timeOpts);
  const endTime = end.toLocaleTimeString([], timeOpts);
  const startDay = start.toLocaleDateString([], dateOpts);
  const endDay = end.toLocaleDateString([], dateOpts);
  if (startDay === endDay) return `${startTime} – ${endTime}, ${startDay}`;
  return `${startTime}, ${startDay} – ${endTime}, ${endDay}`;
}

function formatEndsIn(endIso, nowMs) {
  const diffMin = Math.ceil((new Date(endIso).getTime() - nowMs) / 60000);
  if (diffMin <= 0) return 'Ending now';
  if (diffMin < 60) return `Ends in ${diffMin} min`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return mins === 0 ? `Ends in ${hrs} hr` : `Ends in ${hrs} hr ${mins} min`;
}

export default function Dashboard() {
  const [envs, setEnvs] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState('');

  // Book modal state
  const [bookOpen, setBookOpen] = useState(false);
  const [bookForm, setBookForm] = useState(() => createBookingForm());
  const [bookError, setBookError] = useState('');
  const [bookSaving, setBookSaving] = useState(false);

  // Add environment modal state
  const [addOpen, setAddOpen] = useState(false);
  const [envForm, setEnvForm] = useState({ name: '', url: '' });
  const [addError, setAddError] = useState('');
  const [addSaving, setAddSaving] = useState(false);

  // Confirm modal state
  const [confirmState, setConfirmState] = useState(null);
  const [confirmPin, setConfirmPin] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [confirmSaving, setConfirmSaving] = useState(false);

  const dismissToast = useCallback(() => setToast(''), []);

  const load = useCallback(
    () =>
      api('/environments')
        .then((data) => {
          setEnvs(data);
          setLoadError('');
        })
        .catch((e) => setLoadError(e.message)),
    []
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
  const availableTimes = useMemo(() => getAvailableTimes(bookForm.date, nowMs), [bookForm.date, nowMs]);

  useEffect(() => {
    if (!bookOpen) return;
    if (availableTimes.length === 0) {
      if (bookForm.time !== '') setBookForm((prev) => ({ ...prev, time: '' }));
      return;
    }
    if (!availableTimes.some((t) => t.value === bookForm.time)) {
      setBookForm((prev) => ({ ...prev, time: availableTimes[0].value }));
    }
  }, [availableTimes, bookForm.time, bookOpen]);

  const computedRange = useMemo(() => {
    const start = buildDateTime(bookForm.date, bookForm.time);
    if (!start) return null;
    const end = new Date(start.getTime() + Number(bookForm.duration) * 60 * 1000);
    return { start, end };
  }, [bookForm.date, bookForm.time, bookForm.duration]);

  // Live Hourly Schedule slots (7 half-hour blocks starting from current slot)
  const timelineSlots = useMemo(() => {
    const base = Math.floor(nowMs / SLOT_MS) * SLOT_MS;
    return Array.from({ length: 7 }, (_, i) => {
      const ms = base + i * SLOT_MS;
      return {
        start: ms,
        end: ms + SLOT_MS,
        label: new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      };
    });
  }, [nowMs]);

  const timelineDateLabel = useMemo(
    () => new Date(nowMs).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
    [nowMs]
  );

  function openBookModal(preselectedId = '') {
    setNowMs(Date.now());
    setBookError('');
    setBookForm(createBookingForm(preselectedId));
    setBookOpen(true);
  }

  function openAddModal() {
    setAddError('');
    setEnvForm({ name: '', url: '' });
    setAddOpen(true);
  }

  function openConfirm(type, item, envName) {
    setConfirmError('');
    setConfirmPin('');
    setConfirmState({ type, item, envName });
  }

  function closeConfirm() {
    if (confirmSaving) return;
    setConfirmState(null);
    setConfirmPin('');
    setConfirmError('');
  }

  async function submitBooking(e) {
    e.preventDefault();
    if (bookSaving) return;
    setBookError('');
    if (!computedRange) {
      setBookError('Please choose a valid future date and start time.');
      return;
    }
    if (!/^\d{4}$/.test(bookForm.pin)) {
      setBookError('PIN must be exactly 4 digits.');
      return;
    }
    setBookSaving(true);
    try {
      await api('/bookings', 'POST', {
        environment: bookForm.environment,
        person: bookForm.person,
        branch: bookForm.branch,
        start: computedRange.start.toISOString(),
        end: computedRange.end.toISOString(),
        pin: bookForm.pin,
      });
      await load();
      setBookOpen(false);
      setToast('Environment booked');
    } catch (err) {
      setBookError(err.message);
    } finally {
      setBookSaving(false);
    }
  }

  async function submitAddEnv(e) {
    e.preventDefault();
    if (addSaving) return;
    setAddError('');
    setAddSaving(true);
    try {
      await api('/environments', 'POST', envForm);
      await load();
      setAddOpen(false);
      setToast(`Added ${envForm.name.trim()}`);
    } catch (err) {
      setAddError(err.message);
    } finally {
      setAddSaving(false);
    }
  }

  async function submitConfirm(e) {
    e.preventDefault();
    if (!confirmState || confirmSaving) return;
    setConfirmError('');
    setConfirmSaving(true);
    const { type, item } = confirmState;
    try {
      if (type === 'delete') {
        await api(`/environments/${item._id}`, 'DELETE');
        await load();
        setConfirmState(null);
        setToast(`Deleted ${item.name}`);
      } else {
        await api(`/bookings/${item._id}/release`, 'PATCH', { pin: confirmPin });
        await load();
        setConfirmState(null);
        setToast(type === 'release' ? 'Environment released' : 'Booking cancelled');
      }
    } catch (err) {
      setConfirmError(err.message);
    } finally {
      setConfirmSaving(false);
    }
  }

  const totalCount = envs?.length ?? 0;
  const freeCount = envs?.filter((e) => !e.current).length ?? 0;
  const busyCount = envs?.filter((e) => e.current).length ?? 0;
  const upcomingCount = envs?.reduce((sum, e) => sum + (e.next?.length ?? 0), 0) ?? 0;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="title-with-pill">
            <h1>Environments</h1>
            <span className="live-pill">
              <span className="pulse-dot dot-free" aria-hidden="true" />
              Auto-refreshing
            </span>
          </div>
          <p className="page-subtitle">Reserve shared test servers and avoid deployment conflicts.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-outline" onClick={openAddModal}>
            + Add environment
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openBookModal()}>
            Book environment
          </button>
        </div>
      </div>

      {/* 4-Card KPI Strip */}
      <section className="summary-grid" aria-label="Environment summary">
        <div className="summary-card">
          <span className="summary-label">Total Environments</span>
          <strong className="summary-value">{envs ? totalCount : '—'}</strong>
        </div>
        <div className="summary-card summary-free">
          <span className="summary-label">Free now</span>
          <strong className="summary-value">{envs ? freeCount : '—'}</strong>
        </div>
        <div className="summary-card summary-busy">
          <span className="summary-label">In use</span>
          <strong className="summary-value">{envs ? busyCount : '—'}</strong>
        </div>
        <div className="summary-card summary-upcoming">
          <span className="summary-label">Upcoming bookings</span>
          <strong className="summary-value">{envs ? upcomingCount : '—'}</strong>
        </div>
      </section>

      {loadError && (
        <div className="error-banner" role="alert">
          <span>Could not load environments: {loadError}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={load}>Retry</button>
        </div>
      )}

      {!envs && !loadError && (
        <div className="empty-state loading-state">Loading environments…</div>
      )}

      {envs?.length === 0 && (
        <div className="empty-state">
          <p>No environments yet. Add your first shared server to start booking.</p>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            + Add environment
          </button>
        </div>
      )}

      {envs?.length > 0 && (
        <>
          <section className="env-grid" aria-label="Environments list">
            {envs.map((env) => {
              const isBusy = Boolean(env.current);
              return (
                <article key={env._id} className={`env-card ${isBusy ? 'is-busy' : 'is-free'}`}>
                  <div className={`accent-bar ${isBusy ? 'bar-busy' : 'bar-free'}`} />
                  <div className="env-card-content">
                    <div className="env-card-head">
                      <div className="env-title-group">
                        <h2 className="mono-name">{env.name}</h2>
                        {env.url && <p className="env-url">{env.url}</p>}
                      </div>
                      <span className={`badge ${isBusy ? 'badge-busy' : 'badge-free'}`}>
                        {isBusy ? 'In use' : 'Free'}
                      </span>
                    </div>

                    {isBusy ? (
                      <div className="booking-box">
                        <div className="booking-top">
                          <strong className="booking-person">{env.current.person}</strong>
                          <span className="chip">{env.current.branch}</span>
                        </div>
                        <p className="booking-meta">{formatTimeRange(env.current.start, env.current.end)}</p>
                        <p className="booking-remaining">{formatEndsIn(env.current.end, nowMs)}</p>
                        <div className="booking-action-row">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm btn-booking-action"
                            onClick={() => openConfirm('release', env.current, env.name)}
                          >
                            Release
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="available-box">
                        <span className="dot dot-free" aria-hidden="true" />
                        <span>Available now</span>
                      </div>
                    )}

                    {env.next.length > 0 && (
                      <div className="upcoming-section">
                        <h3>Upcoming</h3>
                        <ul className="upcoming-list">
                          {env.next.map((b) => (
                            <li key={b._id} className="upcoming-item">
                              <div className="booking-top">
                                <strong className="booking-person">{b.person}</strong>
                                <span className="chip">{b.branch}</span>
                              </div>
                              <p className="booking-meta">{formatTimeRange(b.start, b.end)}</p>
                              <div className="booking-action-row">
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm btn-booking-action"
                                  onClick={() => openConfirm('cancel', b, env.name)}
                                >
                                  Cancel
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="env-card-foot">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openBookModal(env._id)}
                      >
                        Book this server
                      </button>
                      <button
                        type="button"
                        className="btn-delete-link"
                        onClick={() => openConfirm('delete', env)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Live Hourly Schedule Timeline */}
          <section className="timeline-card" aria-label="Live hourly schedule">
            <div className="timeline-head">
              <div>
                <h2>Live Hourly Schedule — {timelineDateLabel}</h2>
                <p className="timeline-sub">
                  Visual overview of active and upcoming locks across all environments ({timelineSlots[0]?.label} – {new Date(timelineSlots[timelineSlots.length - 1]?.end).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })})
                </p>
              </div>
              <div className="timeline-legend">
                <span><i className="legend-swatch swatch-busy" /> In use</span>
                <span><i className="legend-swatch swatch-upcoming" /> Upcoming</span>
                <span><i className="legend-swatch swatch-free" /> Free</span>
              </div>
            </div>
            <div className="table-scroll">
              <div className="timeline-grid">
                <div className="timeline-row timeline-labels">
                  <div>Server</div>
                  {timelineSlots.map((slot) => (
                    <div key={slot.start} className="timeline-label-cell">{slot.label}</div>
                  ))}
                </div>
                {envs.map((env) => {
                  const allBookings = [...(env.current ? [env.current] : []), ...(env.next || [])];
                  return (
                    <div key={env._id} className="timeline-row">
                      <div className="timeline-server mono-name">{env.name}</div>
                      {timelineSlots.map((slot) => {
                        const match = allBookings.find((b) => {
                          const bStart = new Date(b.start).getTime();
                          const bEnd = new Date(b.end).getTime();
                          return bStart < slot.end && bEnd > slot.start;
                        });
                        if (!match) {
                          return <div key={slot.start} className="timeline-cell cell-free" />;
                        }
                        const isActive = env.current && String(match._id) === String(env.current._id);
                        return (
                          <div
                            key={slot.start}
                            className={`timeline-cell ${isActive ? 'cell-busy' : 'cell-upcoming'}`}
                            title={`${match.person} (${match.branch})`}
                          >
                            {match.person}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Book Environment Modal */}
      <Modal
        open={bookOpen}
        title="Book environment"
        onClose={() => !bookSaving && setBookOpen(false)}
      >
        <form className="modal-form" onSubmit={submitBooking}>
          {bookError && (
            <div className="modal-error" role="alert">{bookError}</div>
          )}
          <label>
            Environment
            <select
              required
              value={bookForm.environment}
              onChange={(e) => setBookForm({ ...bookForm, environment: e.target.value })}
            >
              <option value="">Choose a server</option>
              {envs?.map((e) => (
                <option key={e._id} value={e._id}>{e.name}</option>
              ))}
            </select>
          </label>
          <div className="form-two-col">
            <label>
              Your name
              <input
                required
                maxLength={40}
                placeholder="e.g. Asha"
                value={bookForm.person}
                onChange={(e) => setBookForm({ ...bookForm, person: e.target.value })}
              />
            </label>
            <label>
              Branch
              <input
                required
                maxLength={80}
                placeholder="e.g. feat/checkout"
                value={bookForm.branch}
                onChange={(e) => setBookForm({ ...bookForm, branch: e.target.value })}
              />
            </label>
          </div>
          <label>
            Date
            <input
              type="date"
              required
              min={minDate}
              value={bookForm.date}
              onChange={(e) => setBookForm({ ...bookForm, date: e.target.value })}
            />
          </label>
          <div className="form-two-col">
            <label>
              Start time
              <select
                required
                value={bookForm.time}
                disabled={availableTimes.length === 0}
                onChange={(e) => setBookForm({ ...bookForm, time: e.target.value })}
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
                value={bookForm.duration}
                onChange={(e) => setBookForm({ ...bookForm, duration: e.target.value })}
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
          </div>
          {computedRange && (
            <p className="field-hint">Ends {fmt(computedRange.end)}</p>
          )}
          <label>
            4-digit PIN
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              autoComplete="new-password"
              required
              placeholder="••••"
              value={bookForm.pin}
              onChange={(e) =>
                setBookForm({ ...bookForm, pin: e.target.value.replace(/\D/g, '').slice(0, 4) })
              }
            />
            <span className="field-hint">You’ll need this to cancel or release</span>
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              disabled={bookSaving}
              onClick={() => setBookOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={bookSaving || availableTimes.length === 0}
            >
              {bookSaving ? 'Booking…' : 'Book environment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Environment Modal */}
      <Modal
        open={addOpen}
        title="Add environment"
        onClose={() => !addSaving && setAddOpen(false)}
        size="sm"
      >
        <form className="modal-form" onSubmit={submitAddEnv}>
          {addError && (
            <div className="modal-error" role="alert">{addError}</div>
          )}
          <label>
            Name
            <input
              required
              maxLength={40}
              placeholder="e.g. staging-1"
              value={envForm.name}
              onChange={(e) => setEnvForm({ ...envForm, name: e.target.value })}
            />
          </label>
          <label>
            URL (optional)
            <input
              maxLength={200}
              placeholder="https://staging-1.example.com"
              value={envForm.url}
              onChange={(e) => setEnvForm({ ...envForm, url: e.target.value })}
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              disabled={addSaving}
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={addSaving}>
              {addSaving ? 'Saving…' : 'Add environment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Modal (Release / Cancel / Delete) */}
      <Modal
        open={Boolean(confirmState)}
        title={
          confirmState?.type === 'delete'
            ? `Delete ${confirmState.item.name}?`
            : confirmState?.type === 'release'
              ? 'Release environment?'
              : 'Cancel booking?'
        }
        onClose={closeConfirm}
        size="sm"
      >
        {confirmState && (
          <form className="modal-form" onSubmit={submitConfirm}>
            {confirmError && (
              <div className="modal-error" role="alert">{confirmError}</div>
            )}
            <p className="confirm-copy">
              {confirmState.type === 'delete' && (
                <>
                  This will permanently remove <strong>{confirmState.item.name}</strong> and its past booking history.
                </>
              )}
              {confirmState.type === 'release' && (
                <>
                  Release <strong>{confirmState.item.person}</strong>’s active booking on{' '}
                  <span className="chip">{confirmState.item.branch}</span>
                  {confirmState.envName ? ` (${confirmState.envName})` : ''}?
                </>
              )}
              {confirmState.type === 'cancel' && (
                <>
                  Cancel <strong>{confirmState.item.person}</strong>’s booking on{' '}
                  <span className="chip">{confirmState.item.branch}</span> (
                  {formatTimeRange(confirmState.item.start, confirmState.item.end)})?
                </>
              )}
            </p>
            {(confirmState.type === 'release' || confirmState.type === 'cancel') && (
              <label>
                Booking PIN
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoComplete="off"
                  autoFocus
                  placeholder="Enter 4-digit PIN"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
                <span className="field-hint">
                  Enter the 4-digit PIN created when this booking was made.
                </span>
              </label>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                disabled={confirmSaving}
                onClick={closeConfirm}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={confirmSaving}>
                {confirmSaving
                  ? 'Working…'
                  : confirmState.type === 'delete'
                    ? 'Delete'
                    : confirmState.type === 'release'
                      ? 'Release'
                      : 'Cancel booking'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Toast message={toast} onClose={dismissToast} />
    </div>
  );
}
