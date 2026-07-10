"""Imports the UCI 'Diabetes 130-US hospitals' CSV into the SAWA coordination schema.

Real patient/admission data comes from this CSV (not fabricated). The raw dataset has
no admission/discharge dates or live bed occupancy, so this service synthesizes a
realistic demo snapshot:
  - The overwhelming majority of encounters become historical 'Discharged' rows with a
    random admission_date in roughly the last 18 months.
  - A small recent slice (the last rows processed) represents CURRENTLY active hospital
    operations: ~70% 'Admitted' (occupying a real available bed) and ~30% 'Waiting'.

The import is idempotent/resumable: encounter_ids already present in the admissions
table are skipped, and patients already present keep their previously assigned hospital.
"""
import random
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

import pandas as pd
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models.models import (
    Admission,
    AdmissionStatus,
    Bed,
    BedAssignment,
    BedAssignmentStatus,
    BedStatus,
    ClinicalRecord,
    Department,
    Hospital,
    Patient,
    Ward,
)
from app.services.notification_service import notify_admission

DEPARTMENT_NAMES = ["Emergency", "Internal Medicine", "Cardiology", "Surgery", "Pediatrics"]
ACTIVE_SLICE_MAX = 200
ACTIVE_SLICE_MIN_TOTAL_ROWS = 300
ACTIVE_ADMITTED_RATIO = 0.7
HISTORICAL_MAX_DAYS_AGO = 548  # ~18 months
ACTIVE_MAX_DAYS_AGO = 5


def _to_int(val, default=None) -> Optional[int]:
    try:
        if val is None or (isinstance(val, float) and pd.isna(val)):
            return default
        return int(val)
    except (ValueError, TypeError):
        return default


def _to_str(val, default=None) -> Optional[str]:
    if val is None or (isinstance(val, float) and pd.isna(val)):
        return default
    return str(val)


def parse_age_lower_bound(age_bucket) -> int:
    """"[70-80)" -> 70. Defensive against malformed/missing buckets."""
    try:
        cleaned = str(age_bucket).strip().strip("[]()")
        return int(cleaned.split("-")[0])
    except (ValueError, IndexError, AttributeError):
        return 0


def classify_department(admission_type_id, age_bucket, diag_1) -> str:
    """Department/ward heuristic per encounter, per the SAWA import spec."""
    if _to_int(admission_type_id) == 1:
        return "Emergency"
    if parse_age_lower_bound(age_bucket) < 20:
        return "Pediatrics"

    diag_str = _to_str(diag_1, "")
    diag_val = None
    if diag_str and diag_str != "?" and not diag_str.upper().startswith(("E", "V")):
        try:
            diag_val = float(diag_str)
        except ValueError:
            diag_val = None

    if diag_val is not None:
        if (390 <= diag_val <= 459) or diag_str.startswith("4"):
            return "Cardiology"
        if 800 <= diag_val <= 999:
            return "Surgery"

    return "Internal Medicine"


def _chunked(rows: List[dict], size: int):
    for i in range(0, len(rows), size):
        yield rows[i : i + size]


def _bulk_insert(session: Session, table, rows: List[dict], chunk_size: int = 5000):
    if not rows:
        return
    for chunk in _chunked(rows, chunk_size):
        session.execute(table.insert(), chunk)


class BedPool:
    """Tracks currently-available beds per hospital (for live 'Admitted' assignment)
    and the full bed roster per hospital/department (for historical log entries)."""

    def __init__(self, session: Session):
        rows = session.execute(
            select(
                Bed.id, Bed.ward_id, Bed.hospital_id, Bed.status, Department.name.label("dept_name")
            )
            .join(Ward, Ward.id == Bed.ward_id)
            .join(Department, Department.id == Ward.department_id)
        ).all()

        self.live_by_hospital: Dict[int, List[dict]] = defaultdict(list)
        self.hist_by_hospital_dept: Dict[Tuple[int, str], List[int]] = defaultdict(list)
        self.hist_by_hospital: Dict[int, List[int]] = defaultdict(list)

        for bed_id, ward_id, hospital_id, status, dept_name in rows:
            self.hist_by_hospital_dept[(hospital_id, dept_name)].append(bed_id)
            self.hist_by_hospital[hospital_id].append(bed_id)
            if status == BedStatus.Available:
                self.live_by_hospital[hospital_id].append(
                    {"bed_id": bed_id, "ward_id": ward_id, "dept_name": dept_name}
                )

    def pop_live_bed(self, hospital_id: int, dept_name: str) -> Optional[dict]:
        pool = self.live_by_hospital.get(hospital_id, [])
        for idx, entry in enumerate(pool):
            if entry["dept_name"] == dept_name:
                return pool.pop(idx)
        if pool:
            return pool.pop(0)
        return None

    def pick_historical_bed(self, hospital_id: int, dept_name: str, rng: random.Random) -> Optional[int]:
        pool = self.hist_by_hospital_dept.get((hospital_id, dept_name)) or self.hist_by_hospital.get(hospital_id)
        if not pool:
            return None
        return rng.choice(pool)


def run_import(
    session: Session,
    csv_path: str,
    limit: Optional[int] = None,
    seed: int = 42,
    chunk_size: int = 5000,
    progress_every: int = 20000,
) -> dict:
    rng = random.Random(seed)
    now = datetime.now(timezone.utc)

    print(f"[import] Reading CSV: {csv_path}" + (f" (limit={limit})" if limit else " (all rows)"))
    read_kwargs = {"dtype": {"diag_1": str, "diag_2": str, "diag_3": str}}
    if limit:
        read_kwargs["nrows"] = limit
    df = pd.read_csv(csv_path, **read_kwargs)
    total_read = len(df)
    print(f"[import] Loaded {total_read} rows from CSV.")

    # --- Skip encounters already imported (idempotent / resumable) ---
    existing_encounter_ids = {
        row[0] for row in session.execute(select(Admission.encounter_id))
    }
    df = df[~df["encounter_id"].isin(existing_encounter_ids)].reset_index(drop=True)
    n = len(df)
    print(f"[import] {total_read - n} rows already imported; {n} new rows to process.")
    if n == 0:
        return {"rows_read": total_read, "rows_imported": 0, "admitted": 0, "waiting": 0, "discharged": 0}

    # --- Hospitals ---
    hospitals = session.query(Hospital).order_by(Hospital.id).all()
    hospital_ids = [h.id for h in hospitals]
    if not hospital_ids:
        raise RuntimeError("No hospitals found. Run scripts/init_db.py to seed hospitals first.")

    ward_name_map = {w.id: w.name for w in session.query(Ward).all()}

    # --- Existing patients (for dedupe / consistent hospital assignment across encounters) ---
    unique_patient_nbrs = df["patient_nbr"].unique().tolist()
    existing_patient_hospital: Dict[int, Optional[int]] = {
        row[0]: row[1]
        for row in session.execute(
            select(Patient.patient_nbr, Patient.hospital_id).where(Patient.patient_nbr.in_(unique_patient_nbrs))
        )
    }

    new_patient_nbrs = [p for p in unique_patient_nbrs if p not in existing_patient_hospital]
    first_seen = df.drop_duplicates(subset="patient_nbr", keep="first").set_index("patient_nbr")

    new_patients_by_nbr: Dict[int, dict] = {}
    for patient_nbr in new_patient_nbrs:
        row = first_seen.loc[patient_nbr]
        hospital_id = rng.choice(hospital_ids)
        new_patients_by_nbr[patient_nbr] = {
            "patient_nbr": int(patient_nbr),
            "race": _to_str(row["race"]),
            "gender": _to_str(row["gender"]),
            "age": _to_str(row["age"]),
            "hospital_id": hospital_id,
            "ward_id": None,
        }

    patient_hospital: Dict[int, int] = dict(existing_patient_hospital)
    patient_hospital.update({p: d["hospital_id"] for p, d in new_patients_by_nbr.items()})

    # --- Bed pools ---
    bed_pool = BedPool(session)

    # --- Determine historical vs. active slice ---
    if n >= ACTIVE_SLICE_MIN_TOTAL_ROWS:
        active_slice_size = ACTIVE_SLICE_MAX
    else:
        active_slice_size = max(1, n // 5)
    historical_cutoff = n - active_slice_size
    print(f"[import] {historical_cutoff} historical rows, {active_slice_size} 'live operations' rows.")

    admission_rows: List[dict] = []
    clinical_rows: List[dict] = []
    bed_assignment_rows: List[dict] = []
    bed_status_updates: Dict[int, str] = {}  # bed_id -> new status
    patient_ward_updates: Dict[int, int] = {}  # patient_nbr -> ward_id (existing patients only)
    admitted_events: List[dict] = []  # for notifications, after commit

    counts = {"Admitted": 0, "Waiting": 0, "Discharged": 0}

    for i, row in enumerate(df.itertuples(index=False)):
        encounter_id = int(row.encounter_id)
        patient_nbr = int(row.patient_nbr)
        hospital_id = patient_hospital[patient_nbr]
        dept_name = classify_department(row.admission_type_id, row.age, row.diag_1)
        time_in_hospital = _to_int(row.time_in_hospital, 0) or 0

        is_active = i >= historical_cutoff

        if not is_active:
            admission_date = now - timedelta(days=rng.randint(1, HISTORICAL_MAX_DAYS_AGO))
            discharge_date = admission_date + timedelta(days=time_in_hospital)
            adm_status = AdmissionStatus.Discharged
            counts["Discharged"] += 1

            hist_bed_id = bed_pool.pick_historical_bed(hospital_id, dept_name, rng)
            if hist_bed_id is not None:
                bed_assignment_rows.append(
                    {
                        "encounter_id": encounter_id,
                        "bed_id": hist_bed_id,
                        "status": BedAssignmentStatus.Released,
                        "assigned_at": admission_date,
                        "released_at": discharge_date,
                    }
                )
        else:
            attempt_admit = rng.random() < ACTIVE_ADMITTED_RATIO
            bed_entry = bed_pool.pop_live_bed(hospital_id, dept_name) if attempt_admit else None

            if bed_entry is not None:
                admission_date = now - timedelta(days=rng.randint(0, ACTIVE_MAX_DAYS_AGO), hours=rng.randint(0, 23))
                discharge_date = None
                adm_status = AdmissionStatus.Admitted
                counts["Admitted"] += 1

                bed_id = bed_entry["bed_id"]
                ward_id = bed_entry["ward_id"]
                bed_status_updates[bed_id] = BedStatus.Occupied
                bed_assignment_rows.append(
                    {
                        "encounter_id": encounter_id,
                        "bed_id": bed_id,
                        "status": BedAssignmentStatus.Active,
                        "assigned_at": admission_date,
                        "released_at": None,
                    }
                )
                if patient_nbr in new_patients_by_nbr:
                    new_patients_by_nbr[patient_nbr]["ward_id"] = ward_id
                else:
                    patient_ward_updates[patient_nbr] = ward_id

                admitted_events.append(
                    {
                        "encounter_id": encounter_id,
                        "patient_nbr": patient_nbr,
                        "hospital_id": hospital_id,
                        "ward_name": ward_name_map.get(ward_id, ""),
                    }
                )
            else:
                # No free bed (attempted admit but pool empty), or the 30% Waiting draw.
                admission_date = now
                discharge_date = None
                adm_status = AdmissionStatus.Waiting
                counts["Waiting"] += 1

        admission_rows.append(
            {
                "encounter_id": encounter_id,
                "patient_nbr": patient_nbr,
                "hospital_id": hospital_id,
                "admission_type_id": _to_int(row.admission_type_id),
                "discharge_disposition_id": _to_int(row.discharge_disposition_id),
                "admission_source_id": _to_int(row.admission_source_id),
                "time_in_hospital": time_in_hospital,
                "readmitted": _to_str(row.readmitted),
                "admission_date": admission_date,
                "discharge_date": discharge_date,
                "status": adm_status,
            }
        )
        clinical_rows.append(
            {
                "encounter_id": encounter_id,
                "diag_1": _to_str(row.diag_1),
                "diag_2": _to_str(row.diag_2),
                "diag_3": _to_str(row.diag_3),
                "num_lab_procedures": _to_int(row.num_lab_procedures),
                "num_medications": _to_int(row.num_medications),
                "number_outpatient": _to_int(row.number_outpatient),
                "number_emergency": _to_int(row.number_emergency),
                "number_inpatient": _to_int(row.number_inpatient),
                "A1Cresult": _to_str(row.A1Cresult),
                "insulin": _to_str(row.insulin),
                "diabetesMed": _to_str(row.diabetesMed),
                "clinical_notes": None,
                "discharge_summary": None,
            }
        )

        if progress_every and (i + 1) % progress_every == 0:
            print(f"[import] Processed {i + 1}/{n} rows...")

    # --- Bulk writes ---
    print("[import] Inserting patients...")
    _bulk_insert(session, Patient.__table__, list(new_patients_by_nbr.values()), chunk_size)

    print("[import] Inserting admissions...")
    _bulk_insert(session, Admission.__table__, admission_rows, chunk_size)

    print("[import] Inserting clinical records...")
    _bulk_insert(session, ClinicalRecord.__table__, clinical_rows, chunk_size)

    print("[import] Inserting bed assignments...")
    _bulk_insert(session, BedAssignment.__table__, bed_assignment_rows, chunk_size)

    if bed_status_updates:
        print(f"[import] Marking {len(bed_status_updates)} beds Occupied...")
        occupied_ids = list(bed_status_updates.keys())
        session.execute(update(Bed.__table__).where(Bed.id.in_(occupied_ids)).values(status=BedStatus.Occupied))

    if patient_ward_updates:
        print(f"[import] Updating ward_id for {len(patient_ward_updates)} existing patients...")
        by_ward: Dict[int, List[int]] = defaultdict(list)
        for patient_nbr, ward_id in patient_ward_updates.items():
            by_ward[ward_id].append(patient_nbr)
        for ward_id, patient_nbrs in by_ward.items():
            session.execute(
                update(Patient.__table__).where(Patient.patient_nbr.in_(patient_nbrs)).values(ward_id=ward_id)
            )

    session.commit()

    # --- Notifications for the small 'live operations' admitted slice only ---
    print(f"[import] Creating {len(admitted_events)} admission notifications...")
    for event in admitted_events:
        notify_admission(
            session,
            event["encounter_id"],
            event["patient_nbr"],
            event["hospital_id"],
            event["ward_name"],
            commit=False,
        )
    session.commit()

    result = {
        "rows_read": total_read,
        "rows_imported": n,
        "admitted": counts["Admitted"],
        "waiting": counts["Waiting"],
        "discharged": counts["Discharged"],
        "new_patients": len(new_patients_by_nbr),
    }
    print(f"[import] Done: {result}")
    return result
