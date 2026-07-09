# Solar Production Tracker

Web app for tracking field production and timesheets on solar / construction sites.
Works on phones, tablets, and laptops. Multi-project, role-based, map-driven.

---

## Get it running (≈ 10 minutes, one click)

### Step 1 — Put this code on GitHub

If you don't already have it on GitHub:

1. Create a free account at [github.com](https://github.com) if you don't have one.
2. Create a new repo (call it `solar-prod-tracker`, make it Private).
3. From this folder, run:
   ```
   git init
   git add .
   git commit -m "first commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/solar-prod-tracker.git
   git push -u origin main
   ```

### Step 2 — Click this button

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

(Or go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** → connect your GitHub repo → **Apply**.)

That's it. Render reads `render.yaml`, provisions:

- A Postgres database (with PostGIS for the site maps)
- The backend API (NestJS)
- The frontend (React, served as a static site)

…and wires the URLs between them automatically. Nothing to fill in.

### Step 3 — Open the URL on your phone

After ~5 minutes both services say "Live" in Render. Click the frontend URL — it'll look like `https://solar-prod-frontend.onrender.com`.

The first time anyone visits, you'll see a **First-time setup** screen. Pick your admin email + password — that becomes your master account. You're in.

**Save the URL on your phone's home screen:**
- iPhone: Safari → Share → **Add to Home Screen**
- Android: Chrome → ⋮ menu → **Install app** or **Add to Home Screen**

It'll behave like a native app — full screen, no browser chrome.

---

## What everyone gets

| Role | Can do |
|---|---|
| **Global admin** | Create projects, add users, assign roles |
| **Project Admin** | Manage memberships for one project |
| **PM** | Edit project config, import KMZ/schedule, approve timesheets |
| **Supervisor** | Log production, enter + approve crew timesheets |
| **Field** | Log own production + own timesheet |
| **Viewer** | See dashboards + maps, no edits |

Add users from inside the app: top-right avatar → **All projects** for navigation, the admin can add users from the same area.

---

## After you're up

- **Add users.** Logged in as admin → go to All projects → use the API (a user-management UI is on the roadmap).
- **Add a project.** Same.
- **Upload a site map.** Map page → upload icon (top-right) → pick a `.kmz`.
- **Import a P6 / MSP schedule.** Coming soon to the UI; for now use the API `POST /api/projects/:id/schedules/import?source=P6`.
- **Log production.** Production page → **+** button.
- **Submit timesheets.** Timesheets page → **+** button → pick personnel → save → submit → supervisor or PM approves.

---

## Cost

| Tier | What | Cost |
|---|---|---|
| Render Free | Postgres + backend + frontend | $0 first 90 days |
| After 90 days | Postgres needs a paid plan | ≈ $7/mo |

The backend on the free plan sleeps after 15 minutes of no traffic — first request after sleep takes ~30 seconds to wake. Fine for evaluation. For production use, upgrade the backend to the Starter plan ($7/mo) and it stays awake.

---

## Local development (optional)

You only need this if you're modifying the code. See:

- [`backend/README.md`](backend/README.md) — Nest, Prisma, PostGIS setup
- [`frontend/README.md`](frontend/README.md) — Vite, MUI, React Query

---

## Architecture (one line)

React (Vite, MUI, Leaflet) → REST/JWT → NestJS (Prisma + PostGIS) → Postgres 16.
