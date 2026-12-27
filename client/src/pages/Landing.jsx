import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <section className="hero">
      <h1>Know who is on staging before you deploy.</h1>
      <p>Book a shared test server, name your branch, and stop overwriting each other’s work.</p>
      <Link to="/dashboard" className="button">Open dashboard</Link>
      <ol>
        <li>Add your team’s environments.</li>
        <li>Book a time with your branch name.</li>
        <li>Release it early when you finish.</li>
      </ol>
    </section>
  );
}
