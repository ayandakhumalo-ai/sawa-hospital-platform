"""SAWA Smart Hospital Coordination Platform - FastAPI application entrypoint."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routers import (
    admissions,
    auth,
    bed_assignments,
    beds,
    dashboards,
    departments,
    hospitals,
    lookups,
    notifications,
    patients,
    reports,
    search,
    transfers,
    users,
    wards,
)

app = FastAPI(
    title="SAWA Smart Hospital Coordination Platform",
    description=(
        "Coordinates operational data (beds, admissions, transfers) across a hospital group. "
        "This platform does NOT replace an EMR - it centralizes coordination information."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api"

app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(users.router, prefix=API_PREFIX)
app.include_router(hospitals.router, prefix=API_PREFIX)
app.include_router(departments.router, prefix=API_PREFIX)
app.include_router(wards.router, prefix=API_PREFIX)
app.include_router(beds.router, prefix=API_PREFIX)
app.include_router(patients.router, prefix=API_PREFIX)
app.include_router(admissions.router, prefix=API_PREFIX)
app.include_router(bed_assignments.router, prefix=API_PREFIX)
app.include_router(transfers.router, prefix=API_PREFIX)
app.include_router(notifications.router, prefix=API_PREFIX)
app.include_router(search.router, prefix=API_PREFIX)
app.include_router(dashboards.router, prefix=API_PREFIX)
app.include_router(reports.router, prefix=API_PREFIX)
app.include_router(lookups.router, prefix=API_PREFIX)


@app.get("/api/health", tags=["health"])
def health_check():
    return {"status": "ok", "service": "sawa-backend"}
