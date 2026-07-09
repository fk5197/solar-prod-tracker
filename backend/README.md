# Solar Production & Timesheet Tracker — Backend

NestJS + Prisma + PostGIS API for the solar/construction production tracker.
Local dev only (no Docker yet).

## Prerequisites

- Node.js 20 LTS
- PostgreSQL 16 with PostGIS extension installed locally
- A database named `solar_prod` (or change `DATABASE_URL` to taste)

## 1. Install Postgres + PostGIS (one-time)

Windows (with the EnterpriseDB installer): tick **PostGIS** in the Stack Builder.
Then in `psql`:

```sql
CREATE DATABASE solar_prod;
\c solar_prod
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- for gen_random_uuid()
```

## 2. Install & configure

```bash
cd backend
npm install
cp .env.example .env
# edit .env — set DATABASE_URL and the two JWT secrets
```

## 3. Migrate the schema

```bash
npm run prisma:migrate -- --name init
```

Prisma can't manage indexes on `Unsupported()` geometry columns, so after the first
migration run the helper that creates the GiST index:

```bash
npm run db:postgis-index
```

(Re-run it whenever you drop and recreate the `MapFeature` table.)

## 4. Seed

Creates the system roles (`ADMIN`, `PM`, `SUPERVISOR`, `FIELD`, `VIEWER`), a global
admin user, and a demo project with four work categories.

```bash
npm run db:seed
```

The admin credentials come from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `.env`
(defaults `admin@example.com` / `ChangeMe!123`).

## 5. Run

```bash
npm run start:dev
# → http://localhost:4000/api
```

## API surface (mounted under `/api`)

| Resource | Path | Notes |
|---|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | `login`/`refresh` are `@Public()` |
| Users (global-admin only) | `GET/POST /users`, `PATCH /users/:id`, `POST /users/:id/reset-password`, `DELETE /users/:id` | `GlobalAdminGuard` |
| Projects | `GET/POST /projects`, `GET/PATCH /projects/:projectId` | List filtered by membership |
| Memberships | `GET/POST /projects/:projectId/memberships`, `DELETE /projects/:projectId/memberships/:userId` | Per-project `ADMIN` only |
| Categories & attributes | `GET/POST /projects/:projectId/categories`, `POST /projects/:projectId/categories/:categoryId/attributes` | Configurable production schema |
| Personnel & crews | `GET/POST/PATCH /projects/:projectId/{personnel,crews}` | Non-login crew records |
| KMZ | `POST /projects/:projectId/kmz/upload`, `GET /projects/:projectId/kmz`, `GET /projects/:projectId/kmz/features` | Multipart upload; features come back as GeoJSON FeatureCollection |
| Schedules | `POST /projects/:projectId/schedules/import?source=P6\|MSP\|Other`, `GET /projects/:projectId/schedules/{imports,activities}`, `POST /projects/:projectId/schedules/activities/:activityId/features` | CSV → Activities |
| Production | `GET/POST /projects/:projectId/production`, `PATCH/DELETE :id`, `GET /production/progress/{by-attribute,by-feature}` | `lat`/`lng` → auto-assign feature via `ST_Contains` |
| Timesheets | `GET/POST /projects/:projectId/timesheets`, `PATCH :id`, `POST :id/{submit,approve,reject}` | Multi-personnel header → entries → lines |
| Reports | `GET /projects/:projectId/reports/{summary,hours-by-activity,productivity}` | All viewer-readable |

## Auth flow

1. `POST /api/auth/login` with `{ email, password }` → returns
   `{ accessToken, refreshToken, user }`.
2. Send `Authorization: Bearer <accessToken>` on every request.
3. When access expires (15m), `POST /api/auth/refresh` with `{ refreshToken }` →
   new pair. The previous refresh token is invalidated (`refreshHash` is rotated).
4. `POST /api/auth/logout` clears the stored refresh hash.

## RBAC model

Two layers:

1. **Global admin** (`User.isGlobalAdmin`) — bypasses every check, only role that
   can create users or projects. Enforced by `GlobalAdminGuard`.
2. **Per-project role** — `ProjectMembership` (User × Project × Role). Routes
   declare `@ProjectRoles('ADMIN', 'PM', ...)` and the `ProjectRoleGuard` reads
   `:projectId` from the request, looks up the membership, and checks the role
   code. Global admins always pass.

## Schema tweaks vs the original handoff

This scaffold ships the three "open tweaks" from the handoff:

1. **Global-admin split** — `User.isGlobalAdmin` is independent of per-project
   `ADMIN` role. Project admins manage one project; global admins do everything.
2. **`budgetedQty` on `AttributeDefinition`** — drives the
   `/production/progress/by-attribute` % complete with no schedule join.
3. **Multi-personnel timesheet header** — `Timesheet` → `TimesheetEntry` (one
   per personnel) → `TimesheetLine` (hours). One foreman can submit a single
   sheet covering a whole crew.

## Geometry & spatial queries

`MapFeature.geom` is declared `Unsupported("geometry(Geometry, 4326)")` because
Prisma can't type it. All spatial work goes through `$queryRaw` / `$executeRaw`:

- Insert: `ST_SetSRID(ST_GeomFromGeoJSON(<json>), 4326)` (see `KmzService.ingest`)
- Read: `ST_AsGeoJSON(geom)` (see `KmzService.listFeatures`)
- Auto-assign feature for a point: `ST_Contains(geom, ST_MakePoint(lng, lat))`
  (see `ProductionService.create`)

The GiST index on `geom` is created by `npm run db:postgis-index`, not by Prisma.

## Useful one-offs

```bash
npm run prisma:studio   # GUI over the DB
npm run lint
```

## What's next (Step 4)

`../frontend` — React + Vite + MUI + React Query + Leaflet, with screens for
login, project list, dashboard, map (KMZ + production overlay), production entry,
timesheet entry + approval, and reports.
