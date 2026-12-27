# StagingLock
Know who is on staging before you deploy. StagingLock lets teams book shared test servers so they don't overwrite each other's work.

**Live demo:** https://staginglock.onrender.com
(Free hosting: the first load may take about a minute.)

## Features
- Add and delete environments
- Book by name, branch, date, start time and duration (30 minutes to 8 hours)
- Double booking blocked, even for simultaneous requests
- 4-digit PIN to cancel or release
- Free / In use status and upcoming bookings
- Searchable history

## Technologies
React (Vite), Node.js, Express, MongoDB Atlas (Mongoose), Jest, Supertest

## Architecture
React -> Express REST API -> MongoDB. A unique index on `(environment, slots)` rejects overlapping bookings. PINs are stored only as salted hashes (`scrypt`).

| Method | Route | Purpose |
|---|---|---|
| GET, POST | /api/environments | List or add |
| DELETE | /api/environments/:id | Delete |
| GET, POST | /api/bookings | History or book |
| PATCH | /api/bookings/:id/release | Cancel or release |

## Setup
Requires Node.js 20.19+ or 22.12+ and MongoDB Atlas.
1. In `server`: run `npm install`, copy `.env.example` to `.env`, and fill in `MONGO_URI` and `MONGO_URI_TEST` (use different database names; tests wipe the test database).
2. In `client`: run `npm install`.

## How to run
1. Terminal 1 (`server`): `npm run dev`
2. Terminal 2 (`client`): `npm run dev`
3. Open http://localhost:5173

To run the server tests (in `server`): `npm test`. They cover booking, overlaps, simultaneous requests, input validation and PIN checks.

## Deployment
Hosted on Render as one web service: Express serves the built React app and the API.
- Build: `npm --prefix client install --include=dev && npm --prefix client run build && npm --prefix server install`
- Start: `npm --prefix server start`
- Environment variable: `MONGO_URI`

## Screenshots
**Landing page** — Hero overview with a blocked overlapping booking example.

![Landing page](screenshots/landing.png)

**Interactive demo** — 5-step walkthrough of booking, conflict blocking, and PIN release.

![Interactive demo](screenshots/interactive-demo.png)

**Dashboard** — Environment status summary cards with active and upcoming bookings.

![Dashboard](screenshots/dashboard.png)

**History** — Searchable booking history table with status filter chips and badges.

![History](screenshots/history.png)

[View all screenshots (PDF)](screenshots/StagingLock-screenshots.pdf)

## AI development experience
I used Code0 to understand and review my code. It could not read my local files and once got stuck in a loop, so I pasted code and snippets into its chat. I also used Claude for planning and starter code, and Antigravity for running the app, the UI redesign, the PIN feature and deployment setup.

## Code0 tasks
| Task | How Code0 helped | What I verified | Outcome |
|---|---|---|---|
| Double-booking logic | Explained the unique index on environment and slots | An overlapping booking was refused in the app | No code change |
| PIN security review | Confirmed salted scrypt and timing-safe comparison; warned that a 4-digit PIN is weak without rate limiting | Read `pin.js` and tested a wrong and a correct PIN | Added to known limitations |
| Time slot test cases | Listed alignment, past time, duration and invalid input cases | Found mistakes: its 2024 example dates would be rejected as past unless "now" is passed, and a 24-hour range is 48 slots, not 24 | Used as a checklist, not copied as is |
| Double submit | Suggested a busy flag and a disabled button | Checked the booking form in `Dashboard.jsx` for this protection | Already implemented (`bookSaving` flag and disabled submit button); no code change |

## Known limitations
- No user login or roles
- No limit on wrong PIN attempts
- 4-digit PINs are weak if the database is leaked
- Anyone can delete an environment with no running or upcoming bookings
- Does not block real deployments
- After early release, the current 30-minute slot stays reserved
- History shows the latest 100 bookings; cancelled future bookings are removed
- Anyone can add environments
- Bookings made before the PIN feature can be released without a PIN
- Free hosting sleeps when idle

**Next steps:** user login with roles, and a limit on wrong PIN attempts.
