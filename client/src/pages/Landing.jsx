import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Know who is on staging before you deploy.</h1>
          <p className="hero-lead">
            Book a shared test server, name your branch, and stop overwriting each other’s work.
          </p>
          <Link to="/dashboard" className="button hero-cta">Open dashboard</Link>
        </div>

        <aside className="conflict-demo" aria-label="Example of a blocked overlapping booking">
          <div className="demo-head">
            <strong>staging-1</strong>
            <span className="badge badge-busy">In use</span>
          </div>
          <div className="demo-booking demo-active">
            <span className="demo-label">Active booking</span>
            <strong>Asha</strong> on <code>feat/checkout</code>
            <span className="muted">2:00 PM – 4:00 PM</span>
          </div>
          <div className="demo-booking demo-blocked">
            <div className="demo-blocked-top">
              <span className="demo-label">Overlapping request</span>
              <span className="badge badge-blocked">Blocked · 409</span>
            </div>
            <strong>Rohan</strong> on <code>fix/tax-calc</code>
            <span className="muted">3:00 PM – 5:00 PM</span>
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
          <h2>Book a time slot</h2>
          <p>Pick a date, a 30-minute start time, and duration. Overlaps are rejected automatically.</p>
        </div>
        <div className="step-card">
          <span className="step-num">3</span>
          <h2>Release early when done</h2>
          <p>Finish testing ahead of schedule? Release your lock so the next teammate can deploy.</p>
        </div>
      </section>
    </div>
  );
}
