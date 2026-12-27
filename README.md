# StagingLock
Book shared test environments so teammates don't overwrite each other's deployments.

## Features
Add/delete environments, book 30-minute slots (max 8 h) protected by a 4-digit PIN, live free/in-use status, release or cancel with PIN, searchable history, double-booking protection.

## Tech and architecture
React (Vite) -> Express REST API -> MongoDB (Mongoose).
A unique index on `(environment, slots)` makes the database reject overlapping bookings.

| Method | Route | Purpose |
|---|---|---|
| GET/POST | /api/environments | List with status / add |
| DELETE | /api/environments/:id | Delete |
| GET/POST | /api/bookings | History / book (requires 4-digit `pin`) |
| PATCH | /api/bookings/:id/release | Release or cancel (requires matching `pin`) |

## Setup
Needs Node.js 20.19+ (or 22.12+) and MongoDB Atlas.
1. `cd server && npm install`, copy `.env.example` to `.env`, fill in both URIs.
2. `npm run dev`
3. In a second terminal: `cd client && npm install && npm run dev`, open http://localhost:5173

## Tests
`cd server && npm test` (the test database is wiped on each run).

## Screenshots
TODO: add landing, dashboard, double-booking error and history.

## AI development experience (Code0)
TODO: record only what you actually did.
| Task | How Code0 helped | What I verified | Outcome |
|---|---|---|---|
| | | | |

## Known limitations
- PIN protects cancel and release; there is no user login yet.
- Bookings created before PIN support have no PIN and can still be released without one.
- It does not block real deployments.
- Releasing early keeps the current 30-minute slot reserved until it ends, although status shows free.
- Slot boundaries are in UTC (fine for IST).
- History shows the latest 100 bookings; cancelled future bookings are not kept.
