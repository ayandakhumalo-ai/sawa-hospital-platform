# SAWA Smart Hospital Coordination Platform - Backend

A real, runnable FastAPI backend (backed by PostgreSQL) that coordinates operational
data (beds, admissions, transfers) across a hospital group. **This is not an EMR
replacement** - it centralizes coordination information. Real patient/admission data
is imported from the UCI "Diabetes 130-US hospitals 1999-2008" CSV dataset via the
import service; no patient data is fabricated by the application itself.

## Stack

Python 3.11, FastAPI, SQLAlchemy 2.0, Pydantic v2, PostgreSQL (psycopg2-binary),
JWT auth (python-jose) + bcrypt (passlib), pandas (CSV import), reportlab (PDF export),
openpyxl (Excel export), uvicorn.

## 1. Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Copy `.env.example` to `.env` (a working `.env` is already included pointing at the
dev database below) and adjust if needed:

```
DATABASE_URL=postgresql://sawa_app:sawa_dev_pw@localhost:5432/sawa_db
JWT_SECRET=<random secret>
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=480
CORS_ORIGINS=http://localhost:5173
```

PostgreSQL role `sawa_app` / database `sawa_db` must already exist (confirmed
reachable during development of this backend).

## 2. Initialize and seed the database

```bash
python scripts/init_db.py
```

Creates all tables and seeds:
- 3 hospitals (SAWA Central / East / North Hospital)
- 5 departments per hospital (Emergency, Internal Medicine, Cardiology, Surgery, Pediatrics)
- 1 ward per department (capacity 20-40 beds)
- Beds matching ward capacity (mostly `Available`, with a realistic sprinkling of
  `Occupied` / `Cleaning` / `Maintenance` / `Reserved`)
- 8 users (see credentials below)

Safe to re-run: it skips seeding if hospitals already exist (tables are always ensured).

## 3. Import the real patient/admission data (CSV)

```bash
# Test with a subset first (fast, ~2-3s for 20k rows):
python scripts/import_diabetes_data.py --limit 20000

# Then import everything (~10s for the full ~101,766-row dataset):
python scripts/import_diabetes_data.py
```

The import is **idempotent/resumable** - encounters already present are skipped, so
running it again with a higher/no `--limit` only processes the new rows. It:

- Deduplicates patients by `patient_nbr` (race/gender/age taken from first occurrence),
  assigning each unique patient to one of the 3 hospitals at random (consistent across
  all of that patient's encounters).
- Synthesizes admission/discharge dates since the raw dataset has none: the vast
  majority of encounters become historical `Discharged` rows (admission date randomly
  within the last ~18 months); a small recent slice (~200 rows, the tail of whatever
  was processed) represents *current* live operations - ~70% `Admitted` (occupying a
  real available bed) and ~30% `Waiting`.
- Picks a department/ward per encounter using a heuristic on admission type, age
  bucket, and `diag_1` (Emergency / Pediatrics / Cardiology / Surgery / Internal
  Medicine fallback).
- Creates one `ClinicalRecord` per encounter (diagnoses, lab/medication counts,
  A1C/insulin/diabetesMed) with empty `clinical_notes` and `discharge_summary` for
  ward doctors to fill in later.
- Creates `Notification` rows only for the small "live operations" admitted slice
  (not for the ~101k historical bulk rows, to avoid notification spam).

## 4. Run the API

```bash
uvicorn app.main:app --reload --port 8000
```

- Docs: http://localhost:8000/docs
- Health check: http://localhost:8000/api/health
- CORS is open to `http://localhost:5173` (the frontend dev server).

## Seeded login credentials

Password for **every** seeded account: `Sawa@2026`

| Email | Role | Hospital |
|---|---|---|
| admin@sawa.health | administrator | (all hospitals) |
| quality@sawa.health | head_of_quality | (all hospitals) |
| bedmanager.central@sawa.health | bed_manager | SAWA Central Hospital |
| doctor.central@sawa.health | ward_doctor | SAWA Central Hospital |
| bedmanager.east@sawa.health | bed_manager | SAWA East Hospital |
| doctor.east@sawa.health | ward_doctor | SAWA East Hospital |
| bedmanager.north@sawa.health | bed_manager | SAWA North Hospital |
| doctor.north@sawa.health | ward_doctor | SAWA North Hospital |

Example login:

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@sawa.health","password":"Sawa@2026"}'
```

## Notes on "forgot password"

There is no paid email/SMS provider wired up (per project constraints, only free/open
source packages are used). `POST /api/auth/forgot-password` creates and persists a
`PasswordResetToken` and returns/logs it directly (fine for this open-source/dev
deployment) instead of emailing it; `POST /api/auth/reset-password` consumes it.

## Project layout

```
backend/
  app/
    core/        settings (.env), security (JWT + bcrypt + role guards)
    db/          SQLAlchemy engine/session/Base
    models/      ORM models (User, Hospital, Department, Ward, Bed, Patient,
                 Admission, ClinicalRecord, BedAssignment, Transfer, Notification,
                 PasswordResetToken)
    schemas/     Pydantic Create/Update/Read schemas
    api/routers/ one router per resource, mounted under /api
    services/    import_service, notification_service, report_service, ai/ (placeholder)
  scripts/       init_db.py, import_diabetes_data.py
```

## What was verified while building this

- `pip install -r requirements.txt` inside `backend/venv` succeeds (all prebuilt
  wheels for linux x86_64, no source builds needed).
- `python scripts/init_db.py` ran against the live Postgres DB and seeded 3
  hospitals / 15 departments / 15 wards / 424 beds / 8 users.
- `python scripts/import_diabetes_data.py --limit 20000` then (resuming) the
  unlimited full run together imported all 101,766 CSV rows into 71,518 unique
  patients - matching the UCI dataset's well-documented patient count, a strong
  correctness signal for the dedup logic.
- `uvicorn app.main:app` started and responded correctly to `/api/health`,
  `/api/auth/login`, `/api/auth/me`, all four `/api/dashboard/*` endpoints,
  `/api/lookups`, `/api/search`, and PDF/Excel report exports.
- The full Waiting -> Admitted -> Discharged admission lifecycle was exercised live
  through the HTTP API: admitting assigned a real free bed and flipped it to
  `Occupied` with an `Active` BedAssignment + notification; discharging released the
  bed back to `Available` with a `Released` BedAssignment + notification.
