# StagingLock
Know who is on staging before you deploy. StagingLock lets teams book shared test servers so they don't overwrite each other's work.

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

## Setup and run
Requires Node.js 20.19+ or 22.12+ and MongoDB Atlas.
1. In `server`: `npm install`, copy `.env.example` to `.env`, fill in `MONGO_URI` and `MONGO_URI_TEST` (use different database names; tests wipe the test one), then `npm run dev`
2. In `client` (second terminal): `npm install`, `npm run dev`
3. Open http://localhost:5173

## Testing
In `server`: `npm test`. Also tested manually: booking, overlap refusal, cancellation.

## Screenshots
No screenshots added yet (`screenshots/` folder does not exist in this repo).

## AI development experience
Code0 could not read my local files, and one request got stuck in a loop, so I pasted code into its chat. I also used Claude for planning and starter code, and Antigravity for running the app, the UI redesign and the PIN feature.

| Code0 task | How it helped | What I verified | Outcome |
|---|---|---|---|
| Double-booking logic | Explained the unique index | An overlapping booking was refused | No code change |

## Known limitations
- No user login or roles
- No limit on wrong PIN attempts
- Anyone can delete an environment with no running or upcoming bookings
- Does not block real deployments
- After early release, the current 30-minute slot stays reserved
- History shows the latest 100 bookings; cancelled future bookings are removed
