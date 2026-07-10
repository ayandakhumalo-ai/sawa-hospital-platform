# SAWA — Smart Hospital Coordination Platform (Frontend)

React + TypeScript + Vite frontend for coordinating operational hospital-group
data (beds, admissions, transfers, executive dashboards). This is **not** an
EMR — all clinical/patient data is served by a separate FastAPI backend.

## Stack

- React 18 + TypeScript + Vite
- React Router v6
- @tanstack/react-query for server state
- Zustand (persisted) for auth/session and theme state
- Axios with request/response interceptors
- Tailwind CSS (class-based dark mode)
- Recharts for charts
- lucide-react for icons
- react-hot-toast for notifications
- date-fns for date formatting

## Getting started

```bash
npm install
npm run dev
```

The dev server runs at **http://localhost:5173** by default.

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Environment

Configuration lives in `.env`:

```
VITE_API_URL=http://localhost:8000/api
```

Point `VITE_API_URL` at the real backend when integrating — no other code
changes should be required. The Axios instance (`src/lib/axios.ts`) reads this
value at startup.

## Project structure

```
src/
  types/            Shared TypeScript types matching the backend API contract
  lib/               axios instance, react-query client, chart color helpers
  store/             Zustand stores (auth, theme) — persisted to localStorage
  services/api/      One file per REST resource — the only place that knows
                     about endpoint paths/shapes. Add a new resource here.
  hooks/             React-query hooks (queries + mutations) per resource
  components/
    common/          StatCard, DataTable, Modal, Badge, EmptyState, spinners, ChartCard
    layout/          Sidebar, Topbar, AppLayout, nav config
    guards/          AuthGuard, RoleGuard
    search/          Global search dropdown
    notifications/   Notification bell dropdown
  pages/             One folder per route/feature area
```

## Auth & roles

Roles: `administrator`, `bed_manager`, `ward_doctor`, `head_of_quality`.
After login, all roles land on `/dashboard`, which renders a different
dashboard component based on the logged-in user's role. `/users` is
administrator-only (enforced by `RoleGuard`). Session (JWT + user object) is
persisted to `localStorage` via the Zustand auth store; a 401 response clears
the session and redirects to `/login`.

## Integration notes for the backend team

- All endpoint shapes are typed in `src/types/index.ts` and consumed only
  through `src/services/api/*` — if the backend response shape differs, that
  is the only layer that needs to change.
- Report exports (`/reports/{type}/export`) are expected to return a raw file
  blob; the frontend triggers a browser download from it.
- The notification bell polls `/notifications` every 30s via react-query
  `refetchInterval` — no websocket is assumed.
- Global search debounces input (300ms) before calling `/search?q=`.
- `forgot-password` always shows a generic success message regardless of the
  API response, to avoid leaking whether an email is registered.
