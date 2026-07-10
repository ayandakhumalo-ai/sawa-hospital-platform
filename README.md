# SAWA Smart Hospital Coordination Platform

Coordinates operational data (bed management, admissions, transfers, executive
dashboards) across a hospital group. Does not replace existing hospital EMRs —
real patient/admission data is imported from the UCI "Diabetes 130-US
Hospitals (1999-2008)" dataset in `data/`.

- `backend/` — FastAPI + PostgreSQL API, JWT auth with role-based access,
  CSV import service. See `backend/README.md`.
- `frontend/` — React + TypeScript + Vite SPA. See `frontend/README.md`.
- `data/` — source dataset (`diabetic_data.csv`, `IDS_mapping.csv`).

## Prerequisites

- PostgreSQL running locally with a `sawa_db` database owned by a `sawa_app`
  role (see `backend/.env` for the connection string already configured for
  this machine).
- Python 3.11+, Node 18+.

## Run it

**Backend** (http://localhost:8000, docs at `/docs`):

```bash
cd backend
source venv/bin/activate        # venv already created + deps installed
python scripts/init_db.py       # idempotent: creates tables + seeds demo data
python scripts/import_diabetes_data.py   # imports the full dataset (already run)
uvicorn app.main:app --reload --port 8000
```

**Frontend** (http://localhost:5173):

```bash
cd frontend
npm install     # already run
npm run dev
```

The frontend reads the API base URL from `frontend/.env` (`VITE_API_URL`,
defaults to `http://localhost:8000/api`) — no code changes needed to point at
a different backend host.

## Login credentials

All seeded accounts use the password `Sawa@2026`:

| Email | Role | Hospital |
|---|---|---|
| admin@sawa.health | Administrator | All |
| quality@sawa.health | Head of Quality | All |
| bedmanager.central@sawa.health | Bed Manager | SAWA Central Hospital |
| doctor.central@sawa.health | Ward Doctor | SAWA Central Hospital |
| bedmanager.east@sawa.health | Bed Manager | SAWA East Hospital |
| doctor.east@sawa.health | Ward Doctor | SAWA East Hospital |
| bedmanager.north@sawa.health | Bed Manager | SAWA North Hospital |
| doctor.north@sawa.health | Ward Doctor | SAWA North Hospital |

## Data snapshot

The full dataset (101,766 encounters / 71,518 unique patients) is imported.
A small recent slice is treated as "live" hospital activity (Waiting/Admitted
with real bed assignments); the rest is historical (Discharged), which is
what feeds the Head of Quality trend charts and reports.

## Notes on architecture

- No AI/predictive features are implemented. `backend/app/services/ai/` is a
  placeholder package left empty so predictive modules can be added later
  without refactoring the rest of the API.
- Only free/open-source packages are used throughout (FastAPI, SQLAlchemy,
  PostgreSQL, reportlab, openpyxl, React, Recharts, Tailwind, etc.) — no paid
  third-party services (e.g. "forgot password" issues a logged reset token
  rather than integrating a paid email provider).
