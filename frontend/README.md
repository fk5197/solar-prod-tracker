# Solar Production & Timesheet Tracker — Frontend

React + Vite + MUI + React Query + Leaflet. Talks to the NestJS backend over REST + JWT.

## Prerequisites

- Node.js 20 LTS
- The backend running on `http://localhost:4000` (see `../backend/README.md`)

## Setup

```bash
cd frontend
npm install
cp .env.example .env
# .env: VITE_API_BASE_URL=http://localhost:4000
npm run dev
# → http://localhost:5173
```

Sign in with the seeded admin (default `admin@example.com` / `ChangeMe!123`).

## Screens

| Route | Purpose |
|---|---|
| `/login` | Email + password sign-in. Tokens go in `localStorage` (`spt.access`, `spt.refresh`). |
| `/projects` | List of projects the user is a member of. Click "Open" to set the current project and jump to the dashboard. |
| `/dashboard` | Project summary cards + per-attribute progress bars (`actualQty / budgetedQty`). |
| `/map` | Leaflet site map. Upload a `.kmz` (writes to `MapFeature` with `ST_GeomFromGeoJSON`). Choropleth styles each polygon by progress when an attribute is picked. |
| `/production` | Form to log a production record + recent records table. The category/attribute selector cascades and prefills `unit`. |
| `/timesheets` | List with status filter + "New" dialog (date + multi-select personnel → one default 8h regular line per entry). |
| `/timesheets/:id` | Multi-personnel header → entries → lines view. Submit / approve / reject with reason. |
| `/reports` | Approved hours by activity (with date range) + productivity (qty/hr). |

## Layout

```
src/
  api/        # Axios client + JWT refresh + one module per backend resource
  state/      # Zustand auth store
  components/ # AppShell, ProtectedRoute, ProjectPicker
  hooks/      # useCurrentProjectId — used by all project-scoped pages
  pages/      # one component per screen
  routes/     # router config
  theme.ts    # MUI theme (construction blue + safety orange)
```

## Auth flow

- `login` POSTs to `/api/auth/login`, stores access + refresh in localStorage.
- An Axios request interceptor adds `Authorization: Bearer <access>`.
- On `401`, a response interceptor calls `/api/auth/refresh` once (deduped across in-flight requests), retries the original, or redirects to `/login`.
- `useAuth.bootstrap()` runs on app mount and hydrates from `/api/auth/me`.

## Current project

`auth-store.currentProjectId` (also persisted in localStorage as `spt.currentProject`)
drives the `ProjectPicker` in the app bar and gates every project-scoped page via
`useCurrentProjectId()` — landing on `/dashboard` with no project redirects to `/projects`.

## Notes

- Leaflet's CSS is loaded from CDN in `index.html` to keep the bundle small.
- Forms use `react-hook-form` for simple validation; tables are plain MUI `<Table>` (no DataGrid).
- Edits to timesheet lines aren't wired yet on the detail page — only status transitions. Add inline editors as the next step.
