# ShipGate — Release & Incident Readiness Tracker

- **Live Web App (Vercel):** https://shipgate-release-tracker.vercel.app/
- **Live Backend API (Render):** https://shipgate-api.onrender.com/api/health

ShipGate is a full-stack **MERN** application (`MongoDB`, `Express.js`, `React.js`, `Node.js`) built for engineering teams preparing staging and production deployments. Instead of scattering pre-release checklists across chat threads and spreadsheets, ShipGate keeps release gates, rollback plans, readiness percentages, and active incidents in one structured workspace.

## Core Features

- **Release Queue & Readiness Score:** Track upcoming deployments by service, semver tag, environment (`staging` / `production`), target date, and commit SHA, with automatic readiness percentage calculation from checklist items.
- **Interactive Pre-Release Checklists:** Categorize checks (`Migrations`, `Security`, `Observability`, `Testing`, `Rollback`), toggle completion in real time, add custom checks, and update release gate statuses (`draft`, `in_review`, `ready`, `shipped`, `halted`).
- **Incident Triage & Release Linking:** Log `sev1`–`sev4` incidents, link them directly to a pending release, append chronological triage notes, record root cause & mitigation, and resolve incidents cleanly.
- **Search & Filtering:** Filter releases by environment, status, or keyword across service name, owner, and summary.
- **Zero-Friction Local Dev + Real MongoDB:** Uses Mongoose schemas and MongoDB natively via `MONGO_URI`, with an optional `USE_IN_MEMORY_DB=true` mode backed by `mongodb-memory-server` when a local `mongod` service is not installed.

## Architecture

```text
shipgate-release-tracker/
├── client/                  # React 18 + Vite frontend
│   └── src/
│       ├── api/client.js    # Fetch wrapper for /api/releases and /api/incidents
│       ├── components/      # SummaryStrip, ReleaseList, ReleaseInspector, IncidentList, Modals
│       ├── App.jsx
│       └── styles.css       # Warm editorial UI tokens & responsive layout
└── server/                  # Node.js + Express + Mongoose backend
    ├── src/
    │   ├── config/db.js     # Mongoose connection + optional mongodb-memory-server
    │   ├── data/seedData.js # Realistic engineering releases & incidents
    │   ├── middleware/      # Centralized errorHandler & 404 handling
    │   ├── models/          # Release.js & Incident.js schemas + virtuals
    │   ├── routes/          # /api/releases & /api/incidents REST endpoints
    │   ├── app.js           # Exported Express app for runtime and Supertest
    │   ├── index.js         # Server bootstrap
    │   └── seed.js          # Standalone database seed script
    └── tests/api.test.js    # Vitest + Supertest integration test suite
```

## Setup & Running Locally

### Prerequisites
- Node.js `>= 18`
- npm `>= 9`
- MongoDB (local `mongod` or MongoDB Atlas URI) — *optional if using `USE_IN_MEMORY_DB=true`*

### 1. Install Dependencies

```bash
npm run install:all
npm install
```

### 2. Configure Environment

Copy `server/.env.example` to `server/.env`:

```env
PORT=5050
MONGO_URI=mongodb://127.0.0.1:27017/shipgate
USE_IN_MEMORY_DB=true
CLIENT_ORIGIN=http://localhost:5173
```

- Set `USE_IN_MEMORY_DB=false` and point `MONGO_URI` to your running MongoDB instance for persistent storage.
- Keep `USE_IN_MEMORY_DB=true` to boot immediately with seeded sample data in an ephemeral MongoDB instance.

### 3. Run Development Servers

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5050/api/health`

### 4. Run Tests & Production Build

```bash
npm test
npm run build
```

## API Reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service & database connectivity status |
| `GET` | `/api/releases/summary` | Aggregate readiness score, ready/halted counts, active incidents |
| `GET` | `/api/releases` | List releases (supports `environment`, `status`, `search`) |
| `GET` | `/api/releases/:id` | Single release with linked incidents |
| `POST` | `/api/releases` | Create a release |
| `PATCH` | `/api/releases/:id` | Update release fields or gate status |
| `DELETE` | `/api/releases/:id` | Delete a release and unlink incidents |
| `POST` | `/api/releases/:id/checklist` | Add a checklist item |
| `PATCH` | `/api/releases/:id/checklist/:itemId` | Toggle or edit a checklist item |
| `DELETE` | `/api/releases/:id/checklist/:itemId` | Remove a checklist item |
| `GET` | `/api/incidents` | List incidents (supports `status`, `severity`, `search`) |
| `POST` | `/api/incidents` | Create an incident |
| `PATCH` | `/api/incidents/:id` | Update status, root cause, or mitigation |
| `POST` | `/api/incidents/:id/timeline` | Append a chronological response note |
| `DELETE` | `/api/incidents/:id` | Delete an incident |

## Known Limitations

- Authentication & RBAC are intentionally omitted in this version; owner attribution is stored as plain text to keep onboarding frictionless for small teams.
- Checklist changes and incident notes do not yet emit WebSocket push updates across concurrent browser tabs (manual/action-triggered refresh is used).
- `USE_IN_MEMORY_DB=true` resets data on server restart; use a persistent `MONGO_URI` for production or long-lived staging.

## CodeZero (`frigga.code0`) Development Experience

- **Installed Extension:** `frigga.code0` `v2.3.4` in VS Code `1.149.0` on Windows 11 (`10.0.26300`).
- **Verification Note:** Below are the planned 4 CodeZero development workflows for this repository. Live interactive Frigga account sign-in in VS Code is required before marking the execution outcomes as verified:

| # | Development Activity | How CodeZero Assists | Independent Verification | Status |
| --- | --- | --- | --- | --- |
| 1 | Cross-layer schema & route tracing | Use **CodeZero: Functions** and **CodeZero: Graph** to trace `Release.checklist` updates from React `ReleaseInspector` to `server/src/routes/releases.js` | Verified virtual `readinessScore` calculation against `tests/api.test.js` | Pending live CodeZero sign-in screenshot |
| 2 | Edge-case testing with `Test Writer` specialist | Ask CodeZero `Test Writer` for malformed ObjectId and unlinked incident deletion edge cases | Executed `npm test` (`vitest run`) to confirm HTTP 400/404 and `$set: { releaseId: null }` behavior | Pending live CodeZero chat log |
| 3 | Pre-merge security review with `Security Reviewer` | Run `Security Reviewer` over `server/src/routes/` for regex injection and validation gaps | Confirmed regex escaping in `search` filters (`replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`) | Pending live CodeZero specialist report |
| 4 | Git history & branch hygiene via **Git Tree** | Inspect commit graph and working tree diffs before pushing to GitHub | Verified clean `git status` and production Vite build | Pending live CodeZero Git Tree screenshot |
