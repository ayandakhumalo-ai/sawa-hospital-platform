#!/usr/bin/env python3
"""Creates all tables and seeds baseline demo data:
  - 3 hospitals, each with 5 departments (Emergency, Internal Medicine, Cardiology,
    Surgery, Pediatrics), each department with 1 ward (capacity 20-40), and beds
    matching ward capacity (mostly Available, a few Occupied/Cleaning/Maintenance/Reserved).
  - Seed users (admin, head of quality, and per-hospital bed manager + ward doctor).

Safe to re-run: skips seeding if hospitals already exist.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.security import hash_password
from app.db.base import Base, SessionLocal, engine
from app.models.models import Bed, BedStatus, Department, Hospital, User, UserRole, Ward

SEED_PASSWORD = "Sawa@2026"

DEPARTMENTS = ["Emergency", "Internal Medicine", "Cardiology", "Surgery", "Pediatrics"]

HOSPITALS = [
    {
        "name": "SAWA Central Hospital",
        "slug": "central",
        "region": "Central Region",
        "address": "12 Unity Avenue, Central District",
        "phone": "+27-11-555-0101",
    },
    {
        "name": "SAWA East Hospital",
        "slug": "east",
        "region": "Eastern Region",
        "address": "45 Sunrise Road, East District",
        "phone": "+27-11-555-0202",
    },
    {
        "name": "SAWA North Hospital",
        "slug": "north",
        "region": "Northern Region",
        "address": "78 Baobab Street, North District",
        "phone": "+27-11-555-0303",
    },
]


def bed_status_for_index(idx: int) -> BedStatus:
    """Mostly Available, with a sprinkling of other statuses for realism."""
    if idx % 17 == 0:
        return BedStatus.Cleaning
    if idx % 23 == 0:
        return BedStatus.Maintenance
    if idx % 29 == 0:
        return BedStatus.Reserved
    if idx % 11 == 0:
        return BedStatus.Occupied
    return BedStatus.Available


def main():
    print("Creating all tables (if not already present)...")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    credentials = []

    try:
        if db.query(Hospital).count() > 0:
            print("Hospitals already seeded; skipping data seed. (Tables are ensured to exist.)")
            return

        rng = random.Random(7)
        bed_counter = 1

        for h_def in HOSPITALS:
            hospital = Hospital(
                name=h_def["name"],
                region=h_def["region"],
                address=h_def["address"],
                phone=h_def["phone"],
            )
            db.add(hospital)
            db.flush()  # get hospital.id

            hospital_code = h_def["slug"][0].upper()  # e.g. "C", "E", "N"

            for dept_name in DEPARTMENTS:
                department = Department(hospital_id=hospital.id, name=dept_name)
                db.add(department)
                db.flush()

                capacity = rng.randint(20, 40)
                ward = Ward(
                    department_id=department.id,
                    hospital_id=hospital.id,
                    name=f"{dept_name} Ward",
                    capacity=capacity,
                )
                db.add(ward)
                db.flush()

                for i in range(capacity):
                    bed_number = f"{hospital_code}-{100 + bed_counter}"
                    bed_counter += 1
                    bed = Bed(
                        ward_id=ward.id,
                        hospital_id=hospital.id,
                        bed_number=bed_number,
                        status=bed_status_for_index(i),
                    )
                    db.add(bed)

            # Per-hospital users
            bed_manager_email = f"bedmanager.{h_def['slug']}@sawa.health"
            doctor_email = f"doctor.{h_def['slug']}@sawa.health"

            db.add(
                User(
                    email=bed_manager_email,
                    first_name=h_def["slug"].capitalize(),
                    last_name="Bed Manager",
                    role=UserRole.bed_manager,
                    hospital_id=hospital.id,
                    hashed_password=hash_password(SEED_PASSWORD),
                )
            )
            db.add(
                User(
                    email=doctor_email,
                    first_name=h_def["slug"].capitalize(),
                    last_name="Ward Doctor",
                    role=UserRole.ward_doctor,
                    hospital_id=hospital.id,
                    hashed_password=hash_password(SEED_PASSWORD),
                )
            )
            credentials.append((bed_manager_email, "bed_manager", h_def["name"]))
            credentials.append((doctor_email, "ward_doctor", h_def["name"]))

        # Global users (no hospital scope)
        db.add(
            User(
                email="admin@sawa.health",
                first_name="System",
                last_name="Administrator",
                role=UserRole.administrator,
                hospital_id=None,
                hashed_password=hash_password(SEED_PASSWORD),
            )
        )
        db.add(
            User(
                email="quality@sawa.health",
                first_name="Group",
                last_name="Quality Lead",
                role=UserRole.head_of_quality,
                hospital_id=None,
                hashed_password=hash_password(SEED_PASSWORD),
            )
        )
        credentials.insert(0, ("quality@sawa.health", "head_of_quality", "(all hospitals)"))
        credentials.insert(0, ("admin@sawa.health", "administrator", "(all hospitals)"))

        db.commit()
        print("Seed complete.")

    finally:
        db.close()

    print("\n" + "=" * 70)
    print("SAWA seeded login credentials (password for ALL accounts below):")
    print(f"  Password: {SEED_PASSWORD}")
    print("-" * 70)
    for email, role, hospital in credentials:
        print(f"  {email:<38} role={role:<16} hospital={hospital}")
    print("=" * 70)


if __name__ == "__main__":
    main()
