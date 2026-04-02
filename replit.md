# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Real-time**: WebSockets (ws package)

## Application: Lifyx — Emergency Response Platform

### Purpose
Full-stack emergency response web app with three roles: Public User, Ambulance Driver, Hospital Admin.

### Features
- **Public User**: Mobile number login/register, unique QR code with medical ID, SOS button with live GPS, Web Bluetooth heart rate monitor
- **Ambulance Driver**: Live emergency list, Google Maps navigation, patient details, one-click accept/assign
- **Hospital Admin**: Real-time dashboard with stats, all cases with heart rate color coding, patient lookup by Medical ID
- **Real-time**: WebSocket broadcast for SOS triggers, location updates, heart rate changes, new media uploads
- **Live Media Upload**: Ambulance drivers can take photos/record videos directly from the app and send them to the hospital in real-time. Hospital dashboard shows a live media gallery per case with lightbox viewer and "+NEW" badge on incoming media.

### Demo Credentials
- Ambulance login: +919876543210 (Arjun Mehta), +919876543211 (Priya Sharma), +919876543212 (Rahul Verma)
- Hospital code: HOSPITAL001 (City General Hospital), HOSPITAL002 (Metro Medical Center)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server + WebSocket
│   └── lifyx/              # React + Vite frontend (preview at /)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

- **users** — Public user profiles with medical ID, blood type, allergies, conditions, emergency contact
- **emergencies** — SOS events with GPS coords, heart rate, status (active/assigned/resolved), ambulance info
- **ambulances** — Registered ambulance drivers with vehicle number and status
- **hospitals** — Hospital admin accounts with access codes

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 + WebSocket server. Routes in `src/routes/`. WebSocket in `src/lib/ws.ts`.

- `pnpm --filter @workspace/api-server run dev` — run the dev server

### `artifacts/lifyx` (`@workspace/lifyx`)

React + Vite frontend for Lifyx. Uses Wouter for routing.

- `pnpm --filter @workspace/lifyx run dev` — run the dev server

### `lib/db` (`@workspace/db`)

Drizzle ORM with PostgreSQL. Push schema: `pnpm --filter @workspace/db run push`

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI spec + Orval codegen. Run codegen: `pnpm --filter @workspace/api-spec run codegen`
