import { useState } from 'react';
import { Link } from 'react-router-dom';

const DEMO_STEPS = [
  {
    id: 1,
    title: 'Status is Free',
    desc: 'staging-1 has no active or upcoming reservations.',
    topBar: 'bar-free',
    dot: 'dot-free',
    badgeClass: 'badge-free',
    badgeText: 'Free',
    note: <><strong>Step 1:</strong> Status is <span className="text-free">Free</span>. Ready for deployment reservations.</>,
  },
  {
    id: 2,
    title: 'Asha books 6:00 PM to 7:00 PM',
    desc: 'Branch payment-fix locked with a 4-digit PIN.',
    topBar: 'bar-busy',
    dot: 'dot-busy',
    badgeClass: 'badge-busy',
    badgeText: 'In use',
    note: <><strong>Step 2:</strong> Asha books <code className="inline-code">6:00 PM – 7:00 PM</code> on branch <code className="inline-code">payment-fix</code>.</>,
  },
  {
    id: 3,
    title: 'Ravi tries 6:30 PM to 7:30 PM',
    desc: 'Overlapping request is rejected with 409 Conflict.',
    topBar: 'bar-danger',
    dot: 'dot-busy',
    badgeClass: 'badge-busy',
    badgeText: 'In use',
    note: <><strong>Step 3:</strong> Ravi tries an overlapping slot (6:30 PM – 7:30 PM). StagingLock refuses it immediately.</>,
  },
  {
    id: 4,
    title: 'Ravi books 7:00 PM to 8:00 PM',
    desc: 'Branch login-update succeeds as Upcoming.',
    topBar: 'bar-busy',
    dot: 'dot-busy',
    badgeClass: 'badge-busy',
    badgeText: 'In use',
    note: <><strong>Step 4:</strong> Ravi books the next free window (7:00 PM – 8:00 PM). It succeeds cleanly under Upcoming.</>,
  },
  {
    id: 5,
    title: 'Asha enters her PIN & releases early',
    desc: 'Current 30-min slot stays reserved until it ends.',
    topBar: 'bar-navy',
    dot: 'dot-free',
    badgeClass: 'status-completed',
    badgeText: 'Released early',
    note: <><strong>Step 5:</strong> After an early release, the current 30-minute slot stays reserved until it ends.</>,
  },
];

const FEATURES = [
  { title: 'Manage environments', text: 'Add and delete environments, with an optional server URL.', tone: 'blue', icon: 'M5 12h14M12 5v14' },
  { title: 'Detailed booking', text: 'Book by name, branch, date, start time and duration.', tone: 'blue', icon: 'M16 2v4M8 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z' },
  { title: 'Flexible time slots', text: 'Start times on the hour or half hour, durations from 30 minutes to 8 hours.', tone: 'blue', icon: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  { title: 'Atomic conflict blocking', text: 'No double booking, even if two people book at the same moment.', tone: 'danger', icon: 'M12 9v2m0 4h.01M5.07 19H18.93a2 2 0 0 0 1.73-3L13.73 4a2 2 0 0 0-3.46 0L3.34 16a2 2 0 0 0 1.73 3Z' },
  { title: 'Live server status', text: 'Live Free and In use status, plus upcoming bookings.', tone: 'free', icon: 'M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  { title: '4-digit PIN lock', text: 'A 4-digit PIN, chosen while booking, needed to cancel or release.', tone: 'busy', icon: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Z' },
  { title: 'Cancel or release early', text: 'Cancel a future booking, or release a running one early.', tone: 'slate', icon: 'M6 18 18 6M6 6l12 12' },
  { title: 'Searchable history', text: 'Searchable booking history across environments, branches, and people.', tone: 'blue', icon: 'M21 21l-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z' },
  { title: 'Auto-refreshing dashboard', text: 'Dashboard refreshes automatically so everyone stays in sync.', tone: 'free', icon: 'M4 4v5h.582m15.356 2A8.001 8.001 0 0 0 4.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 0 1-15.357-2m15.357 2H15' },
];

const HOW_TO_STEPS = [
  'Open the Dashboard.',
  <>Add an environment, for example <code className="inline-code">staging-1</code>.</>,
  'Click "Book environment".',
  'Choose the environment, enter your name and branch, pick the date, start time and duration, and create a 4-digit PIN.',
  'Confirm the booking. Teammates can now see it.',
  'To cancel or release it, click the button on your booking and enter your PIN.',
  'Open History to see past and upcoming bookings.',
];

const RULES = [
  'Past times cannot be booked.',
  'An environment with a running or upcoming booking cannot be deleted.',
  'Deleting an environment also removes its history.',
  'Cancelled future bookings do not appear in History.',
  'After an early release, the current 30-minute slot stays reserved until it ends.',
];

const LIMITATIONS = [
  'No user login or roles',
  'No limit on wrong PIN attempts',
  'Does not block actual deployments',
  'History shows the latest 100 bookings',
];

function CheckIcon({ className = '' }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

function WarnIcon({ className = '' }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4m0 4h.01" />
    </svg>
  );
}

export default function Landing() {
  const [step, setStep] = useState(1);
  const [shakeKey, setShakeKey] = useState(0);

  const activeStep = DEMO_STEPS[step - 1];

  function selectStep(next) {
    setStep(next);
    if (next === 3) setShakeKey((k) => k + 1);
  }

  function handleNextStep() {
    selectStep(step >= 5 ? 1 : step + 1);
  }

  return (
    <div className="landing">
      {/* HERO SECTION */}
      <section className="landing-section hero-section">
        <div className="hero-grid">
          <div className="hero-copy">
            <div className="hero-eyebrow">
              <span className="pulse-dot dot-blue" aria-hidden="true" />
              Shared Test Server Locking for Dev Teams
            </div>
            <h1>Know who is on staging before you deploy.</h1>
            <p className="hero-lead">
              StagingLock is a web app where development teams book shared test servers (environments). Everyone can see who is using which server, on which branch, and until when.
            </p>
            <div className="hero-actions">
              <Link to="/dashboard" className="btn btn-primary btn-lg">
                Open Dashboard
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M13 7l5 5m0 0-5 5m5-5H6" />
                </svg>
              </Link>
              <a href="#interactive-demo" className="btn btn-outline btn-lg">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Try Interactive Demo
              </a>
              <Link to="/history" className="btn btn-ghost btn-lg">
                View History
              </Link>
            </div>
            <div className="trust-strip">
              <span><CheckIcon className="icon-free" /> No double bookings</span>
              <span><CheckIcon className="icon-free" /> 4-digit PIN protection</span>
              <span><CheckIcon className="icon-free" /> Auto-refreshing dashboard</span>
            </div>
          </div>

          <div className="hero-3d-stage" aria-label="Example of a blocked overlapping booking">
            <div className="hero-3d-card">
              <div className="accent-bar bar-busy" />
              <div className="hero-card-body">
                <div className="hero-card-head">
                  <div className="server-title">
                    <span className="dot dot-busy" aria-hidden="true" />
                    <strong className="mono-name">staging-1</strong>
                  </div>
                  <span className="badge badge-busy">In use</span>
                </div>

                <div className="booking-box hero-float-badge">
                  <div className="booking-top-between">
                    <div className="booking-top">
                      <strong className="booking-person">Asha</strong>
                      <span className="chip">feat/checkout</span>
                    </div>
                    <span className="pin-pill">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                        <rect x="3" y="11" width="18" height="10" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      PIN
                    </span>
                  </div>
                  <p className="booking-meta">6:00 PM – 8:00 PM, Dec 27</p>
                  <div className="hero-booking-foot">
                    <span className="booking-remaining">Ends in 45 min</span>
                    <span className="mini-muted">Protected by 4-digit PIN</span>
                  </div>
                </div>

                <div className="demo-blocked hero-float-alert">
                  <div className="demo-blocked-top">
                    <span className="demo-label">Overlapping Request</span>
                    <span className="demo-blocked-code">Blocked • 409</span>
                  </div>
                  <div className="booking-top">
                    <strong className="booking-person">Rohan</strong>
                    <span className="chip chip-danger">fix/tax-calc</span>
                  </div>
                  <p className="booking-meta">7:00 PM – 9:00 PM, Dec 27</p>
                  <p className="demo-error">
                    <WarnIcon />
                    That time is already booked
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEM vs SOLUTION */}
      <section className="landing-section section-divider">
        <div className="two-col-grid">
          <div className="info-card info-card-danger">
            <span className="pill pill-danger">The Problem</span>
            <h2>Overwritten deploys waste hours</h2>
            <p>
              Teams often share a few test servers. One developer deploys code, then another deploys over it without knowing. The first developer’s changes disappear, tests start failing, and time is wasted finding out why.
            </p>
          </div>
          <div className="info-card info-card-free">
            <span className="pill pill-free">The Solution</span>
            <h2>Reserve the server before you push</h2>
            <p>
              A developer books a server for a chosen time and names the branch. Teammates see the booking, and overlapping bookings for the same server are refused.
            </p>
          </div>
        </div>

        <div className="audience-bar">
          <div className="audience-left">
            <span className="audience-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 20h5v-2a3 3 0 0 0-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 0 1 5.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 0 1 9.288 0M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            </span>
            <div>
              <p className="audience-eyebrow">Who It Is For</p>
              <p className="audience-sub">Built for teams sharing staging or test servers.</p>
            </div>
          </div>
          <div className="audience-tags">
            <span>Developers</span>
            <span>Testers</span>
            <span>Small Software Teams</span>
          </div>
        </div>
      </section>

      {/* INTERACTIVE 5-STEP DEMO */}
      <section id="interactive-demo" className="landing-section section-divider">
        <div className="section-center-head">
          <span className="pill pill-navy">Interactive Demo — Sample data only, runs in browser, saves nothing</span>
          <h2>See StagingLock in action</h2>
          <p>
            Walk through a real 5-step scenario on <code className="inline-code">staging-1</code> to see how conflicts are blocked and PIN releases work.
          </p>
        </div>

        <div className="demo-layout">
          <div className="demo-controls">
            {DEMO_STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`demo-step-btn ${step === s.id ? 'is-active' : ''}`}
                onClick={() => selectStep(s.id)}
              >
                <span className="demo-step-num">{s.id}</span>
                <div>
                  <p className="demo-step-title">{s.title}</p>
                  <p className="demo-step-desc">{s.desc}</p>
                </div>
              </button>
            ))}
            <div className="demo-btn-row">
              <button type="button" className="btn btn-primary" onClick={handleNextStep}>
                Next Step →
              </button>
              <button type="button" className="btn btn-outline" onClick={() => selectStep(1)}>
                Reset Demo
              </button>
            </div>
          </div>

          <div className="demo-3d-stage">
            <div
              key={step === 3 ? `shake-${shakeKey}` : 'demo-static'}
              className={`demo-3d-card ${step === 3 ? 'shake-conflict' : ''}`}
            >
              <div className={`accent-bar ${activeStep.topBar}`} />
              <div className="demo-card-inner">
                <div className="demo-card-head">
                  <div>
                    <div className="server-title">
                      <span className={`dot ${activeStep.dot}`} aria-hidden="true" />
                      <h3 className="mono-name demo-server-name">staging-1</h3>
                    </div>
                    <p className="demo-url">https://staging-1.internal.dev</p>
                  </div>
                  <span className={`badge ${activeStep.badgeClass}`}>{activeStep.badgeText}</span>
                </div>

                <div className="demo-stage-body">
                  {step === 1 && (
                    <div className="demo-empty-box">
                      <div className="demo-check-circle"><CheckIcon /></div>
                      <strong>No active bookings on staging-1</strong>
                      <span>Teammates can book a 30-min to 8-hour window immediately.</span>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="booking-box demo-pad">
                      <div className="booking-top-between">
                        <div className="booking-top">
                          <strong className="booking-person">Asha</strong>
                          <span className="chip">payment-fix</span>
                        </div>
                        <span className="pin-pill">🔒 ••••</span>
                      </div>
                      <p className="booking-meta">6:00 PM – 7:00 PM, Dec 27</p>
                      <p className="booking-remaining">Locked with 4-digit PIN • Running now</p>
                    </div>
                  )}

                  {step === 3 && (
                    <>
                      <div className="booking-box demo-row-card">
                        <div>
                          <div className="booking-top">
                            <strong>Asha</strong>
                            <span className="chip">payment-fix</span>
                          </div>
                          <p className="booking-meta">6:00 PM – 7:00 PM</p>
                        </div>
                        <span className="badge badge-busy">Active Lock</span>
                      </div>
                      <div className="demo-blocked demo-blocked-strong">
                        <div className="demo-blocked-top">
                          <span className="demo-blocked-code">Ravi • 6:30 PM – 7:30 PM</span>
                          <span className="demo-blocked-code">Blocked • 409</span>
                        </div>
                        <p className="demo-blocked-headline">“That time is already booked”</p>
                        <p className="demo-blocked-sub">Overlapping bookings for the same server are always refused.</p>
                      </div>
                    </>
                  )}

                  {step === 4 && (
                    <>
                      <div className="booking-box demo-row-card">
                        <div>
                          <div className="booking-top">
                            <strong>Asha</strong>
                            <span className="chip">payment-fix</span>
                          </div>
                          <p className="booking-meta">6:00 PM – 7:00 PM</p>
                        </div>
                        <span className="badge badge-busy">In use</span>
                      </div>
                      <div className="demo-upcoming-row">
                        <div>
                          <div className="booking-top">
                            <strong>Ravi</strong>
                            <span className="chip">login-update</span>
                          </div>
                          <p className="booking-meta">7:00 PM – 8:00 PM</p>
                        </div>
                        <span className="badge status-upcoming">Upcoming ✓</span>
                      </div>
                    </>
                  )}

                  {step === 5 && (
                    <div className="demo-release-box">
                      <div className="booking-top-between">
                        <strong>Asha enters 4-digit PIN</strong>
                        <span className="demo-pin-display">• • • •</span>
                      </div>
                      <div className="demo-verified">
                        <CheckIcon className="icon-free" />
                        <span>PIN verified! Booking marked as <strong>Released early</strong>.</span>
                      </div>
                      <p className="mini-muted">
                        Ravi’s <strong>Upcoming</strong> booking (7:00 PM – 8:00 PM) remains safely scheduled.
                      </p>
                    </div>
                  )}
                </div>

                <div className="demo-note">{activeStep.note}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES GRID (9) */}
      <section className="landing-section section-divider">
        <div className="section-head-left">
          <p className="section-eyebrow">Features</p>
          <h2>Everything your team needs to avoid collisions</h2>
        </div>
        <div className="features-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature-card">
              <div className={`feature-icon tone-${f.tone}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={f.icon} />
                </svg>
              </div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW TO USE (7 STEPS) */}
      <section className="landing-section section-divider">
        <div className="section-head-left">
          <p className="section-eyebrow">How to Use</p>
          <h2>Up and running in 7 simple steps</h2>
        </div>
        <div className="howto-grid">
          {HOW_TO_STEPS.map((content, idx) => (
            <div key={idx} className={`howto-card ${idx === 6 ? 'howto-span-2' : ''}`}>
              <span className={`howto-num ${idx === 6 ? 'is-accent' : ''}`}>{idx + 1}</span>
              <p>{content}</p>
            </div>
          ))}
        </div>
      </section>

      {/* BOOKING STATUSES */}
      <section className="landing-section section-divider">
        <h2 className="section-simple-title">Booking Statuses</h2>
        <div className="status-legend-grid">
          <div className="status-legend-card">
            <span className="badge status-upcoming">Upcoming</span>
            <span>starts later</span>
          </div>
          <div className="status-legend-card">
            <span className="badge status-in-use">In use</span>
            <span>running now</span>
          </div>
          <div className="status-legend-card">
            <span className="badge status-completed">Completed</span>
            <span>time is over</span>
          </div>
          <div className="status-legend-card">
            <span className="badge status-released">Released early</span>
            <span>ended before its planned time</span>
          </div>
        </div>
      </section>

      {/* RULES & LIMITATIONS */}
      <section className="landing-section section-divider">
        <div className="two-col-grid">
          <div className="info-card">
            <h2 className="list-title"><span className="dot dot-blue" aria-hidden="true" /> Rules</h2>
            <ul className="check-list">
              {RULES.map((item) => (
                <li key={item}><CheckIcon className="icon-blue" /><span>{item}</span></li>
              ))}
            </ul>
          </div>
          <div className="info-card">
            <h2 className="list-title"><span className="dot dot-busy" aria-hidden="true" /> Limitations</h2>
            <ul className="check-list">
              {LIMITATIONS.map((item) => (
                <li key={item}><WarnIcon className="icon-busy" /><span>{item}</span></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA / TECH STACK BANNER */}
      <section className="landing-section cta-section">
        <div className="cta-banner">
          <div className="cta-copy">
            <p className="audience-eyebrow">Built With</p>
            <h2>Ready to coordinate your next deploy?</h2>
            <div className="stack-chips">
              <span className="stack-chip stack-react">React</span>
              <span className="stack-chip stack-node">Node.js</span>
              <span className="stack-chip stack-express">Express</span>
              <span className="stack-chip stack-mongo">MongoDB</span>
            </div>
          </div>
          <div className="cta-actions">
            <Link to="/dashboard" className="btn btn-primary btn-lg">Open Dashboard →</Link>
            <Link to="/history" className="btn btn-navy-outline btn-lg">View History</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
