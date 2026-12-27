import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Know who is on staging before you deploy.</h1>
          <p className="hero-lead">
            Book a shared test server, name your branch, protect it with a PIN, and stop overwriting each other’s work.
          </p>
          <div className="hero-actions">
            <Link to="/dashboard" className="btn btn-primary btn-lg">Open dashboard</Link>
            <Link to="/history" className="btn btn-outline btn-lg">View history</Link>
          </div>
        </div>

        <aside className="conflict-demo" aria-label="Example of a blocked overlapping booking">
          <div className="demo-head">
            <strong>staging-1</strong>
            <span className="badge badge-busy">In use</span>
          </div>
          <div className="booking-box">
            <div className="booking-top">
              <strong className="booking-person">Asha</strong>
              <span className="chip">feat/checkout</span>
            </div>
            <p className="booking-meta">6:00 PM – 8:00 PM, 27 Dec</p>
            <p className="booking-remaining">Ends in 45 min</p>
          </div>
          <div className="demo-blocked">
            <div className="demo-blocked-top">
              <span className="demo-label">Overlapping request</span>
              <span className="badge badge-danger">Blocked · 409</span>
            </div>
            <div className="booking-top">
              <strong className="booking-person">Rohan</strong>
              <span className="chip">fix/tax-calc</span>
            </div>
            <p className="booking-meta">7:00 PM – 9:00 PM, 27 Dec</p>
            <p className="demo-error">That time is already booked</p>
          </div>
        </aside>
      </section>

      <section className="steps" aria-label="How it works">
        <div className="step-card">
          <span className="step-num">1</span>
          <h2>Add your environments</h2>
          <p>List every shared staging or QA server your team deploys to.</p>
        </div>
        <div className="step-card">
          <span className="step-num">2</span>
          <h2>Book a time slot with a PIN</h2>
          <p>Pick a date, a 30-minute start time, duration, and a 4-digit PIN. Overlaps are rejected automatically.</p>
        </div>
        <div className="step-card">
          <span className="step-num">3</span>
          <h2>Release early when done</h2>
          <p>Finish testing ahead of schedule? Enter your PIN to release the server for the next teammate.</p>
        </div>
      </section>
    </div>
  );
}
