# ShipGate — Release & Incident Readiness Tracker

> **Live Web App (Vercel):** https://shipgate-release-tracker.vercel.app/  
> **Live API Health (Render):** https://shipgate-api.onrender.com/api/health

ShipGate is a full-stack **MERN** engineering control plane (`MongoDB`, `Express.js`, `React.js`, `Node.js`) built to replace fragmented pre-release spreadsheets and chat threads. Teams track release gates, verify categorized checklists (`Migrations`, `Security`, `Observability`, `Testing`, `Rollback`), document rollback runbooks, and link staging/production incidents directly to pending deployments.

---

## System Architecture

```mermaid
flowchart LR
    U[Engineer Browser] -->|HTTPS| V[Vercel CDN: React 18 + Vite UI]
    V -->|REST JSON + CORS| R[Render Web Service: Express API]
    R -->|Mongoose ODM| M[(MongoDB / In-Memory MongoDB)]
    R -->|Virtuals & Aggregation| S[Readiness Score & Incident Counts]
```

## Release Gate & Incident Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> In_Review: Add Checklist & Rollback Plan
    In_Review --> Ready: All Checks Verified (100%)
    In_Review --> Halted: Linked SEV-1 / SEV-2 Incident
    Halted --> In_Review: Incident Mitigated / Resolved
    Ready --> Shipped: Deployment Promoted
    Shipped --> [*]
```

---

## Key Engineering Features

- **Real-Time Readiness Scoring:** `Release` Mongoose virtuals (`completedChecks`, `totalChecks`, `readinessScore`) compute checklist completion dynamically across `Migrations`, `Security`, `Observability`, `Testing`, and `Rollback`.
- **Release-Linked Incident Triage:** `Incident` documents reference `Release` via `ObjectId`, surfacing open incident blockers directly in the release queue and appending chronological triage notes.
- **Defensive API Design:** Input validation, regex-escaped search filtering, centralized Mongoose error translation (`ValidationError`, `CastError`, `AppError`), and clean unlinking when a release is deleted.
- **Zero-Friction Local + Cloud MongoDB:** Connects to `MONGO_URI` in production/Atlas, or boots with seeded data via `mongodb-memory-server` when `USE_IN_MEMORY_DB=true`.

## Repository Structure

```text
shipgate-release-tracker/
├── client/                  # React 18 + Vite frontend (deployed on Vercel)
│   ├── vercel.json
│   └── src/
│       ├── api/client.js    # Fetch wrapper for /api/health, /api/releases, /api/incidents
│       ├── components/      # SummaryStrip, ReleaseList, ReleaseInspector, IncidentList, Modals
│       └── styles.css       # Control-plane design tokens & responsive layout
├── server/                  # Node.js + Express + Mongoose API (deployed on Render)
│   ├── src/
│   │   ├── config/db.js     # Mongoose + mongodb-memory-server connection manager
│   │   ├── models/          # Release.js & Incident.js schemas + safe partial-populate virtuals
│   │   ├── routes/          # REST endpoints with validation & summary aggregations
│   │   └── middleware/      # errorHandler.js & notFoundHandler
│   └── tests/api.test.js    # Vitest + Supertest integration test suite (4/4 passing)
└── render.yaml              # Render blueprint for shipgate-api
```

## Setup & Running Locally

```bash
npm install
npm run install:all
npm test
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5050/api/health`
- Set `MONGO_URI` and `USE_IN_MEMORY_DB=false` in `server/.env` to connect to a persistent MongoDB instance.

## API Reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB connection status |
| `GET` | `/api/releases/summary` | Aggregate readiness score, ready/halted counts, active incidents |
| `GET` / `POST` | `/api/releases` | List (with `environment`, `status`, `search`) or create releases |
| `GET` / `PATCH` / `DELETE` | `/api/releases/:id` | Inspect release + linked incidents, update gate status, or delete |
| `POST` / `PATCH` / `DELETE` | `/api/releases/:id/checklist/:itemId?` | Manage pre-release checklist items |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/incidents/:id?` | Log, filter, update, or resolve incidents |
| `POST` | `/api/incidents/:id/timeline` | Append chronological triage notes |

## CodeZero (`frigga.code0`) Development Experience

- **Local Environment:** `frigga.code0@2.3.4` in VS Code `1.149.0` on Windows 11 (`10.0.26300`).
- **Verification Note:** Live Frigga OAuth/OTP sign-in is required in VS Code to capture interactive chat/graph screenshots; the workflows below document the planned verification matrix against ground-truth tests:

| # | Development Activity | CodeZero Capability | Independent Verification |
| --- | --- | --- | --- |
| 1 | Cross-layer virtual field tracing | `CodeZero: Functions` & `Graph` | Verified `Release.js` virtuals safely guard partial `.populate()` queries (`api.test.js` caught & verified fix) |
| 2 | Edge-case API testing | `Test Writer` specialist | `vitest run` (`4/4` passing: health, checklist toggle, incident linking, invalid ObjectId/404) |
| 3 | Input & query safety audit | `Security Reviewer` specialist | Verified regex escaping on search params and strict Mongoose enum validators |
| 4 | Commit & diff review | `CodeZero: Git Tree` | Verified clean `main` history and production Vite build |
