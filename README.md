# Andijan Local Taxi Marketplace

A development-stage local taxi marketplace prototype for an initial pilot in northern Andijan. The codebase contains passenger, driver, and admin interfaces, a Node.js/TypeScript API, real-time ride updates, regional service-area checks, fare calculation, and a SQLite-backed data layer.

## Current status

This is an active development project, not a production service. The source includes core marketplace workflows and automated tests, but a successful build does not establish operational readiness, legal compliance, security certification, or a live pilot.

## Main areas

- Passenger, driver, and admin interfaces
- Regional pickup/destination validation
- Ride request and driver assignment lifecycle
- Real-time updates over WebSockets
- Cash fare and commission ledger logic
- Driver verification and support workflows
- Uzbek, Russian, and English interface strings

## Stack

- Backend: Node.js, TypeScript, Express, SQLite
- Frontend: React, TypeScript, Vite, Tailwind CSS, Leaflet
- Realtime: WebSockets
- Maps: Leaflet and OpenStreetMap

## Run locally

Requires Node.js and npm.

1. Install dependencies: npm install
2. Copy .env.example to .env and set a unique JWT_SECRET.
3. Start the backend: npm run dev:backend
4. Start the frontend in another terminal: npm run dev:frontend
5. Open the local Vite URL shown in the terminal.

The backend generates an ephemeral signing secret for local development if JWT_SECRET is not supplied. Production startup is blocked unless JWT_SECRET is explicitly configured. Never reuse demo credentials or development settings in a deployed environment.

## Checks

- npm run build — TypeScript and frontend production builds
- npm run test — backend tests (run against an isolated test database before using this command with any real local data)

## Important limitations

- This repository is a development prototype; it has not been independently security-audited or certified for compliance with data-protection laws.
- The local SQLite database is intentionally not included in the repository. Run the seed command to create demo data.
- Demo users and credentials in the seed/test code are for local testing only.
- Do not deploy publicly without reviewing authentication, secret management, data handling, backups, monitoring, rate limiting, and applicable legal requirements.

## Project documentation

See docs/ for architecture, API design, geography, pricing, database schema, deployment notes, and quality-assurance documentation.
