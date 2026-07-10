"""Role-specific dashboard endpoints returning pre-shaped JSON for direct frontend rendering."""
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import Integer, func
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.base import get_db
from app.models.models import (
    Admission,
    AdmissionStatus,
    Bed,
    BedAssignment,
    BedAssignmentStatus,
    BedStatus,
    ClinicalRecord,
    Hospital,
    Patient,
    Transfer,
    User,
    UserRole,
    Ward,
)

router = APIRouter(prefix="/dashboard", tags=["dashboards"])


@router.get("/bed-manager")
def bed_manager_dashboard(
    hospital_id: Optional[int] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=200),
    db: Session = Depends(get_db),
):
    bed_query = db.query(Bed)
    if hospital_id is not None:
        bed_query = bed_query.filter(Bed.hospital_id == hospital_id)
    beds = bed_query.all()

    total_beds = len(beds)
    available_beds = sum(1 for b in beds if b.status == BedStatus.Available)
    occupied_beds = sum(1 for b in beds if b.status == BedStatus.Occupied)
    cleaning_beds = sum(1 for b in beds if b.status == BedStatus.Cleaning)

    admission_query = db.query(Admission)
    if hospital_id is not None:
        admission_query = admission_query.filter(Admission.hospital_id == hospital_id)
    patients_waiting = admission_query.filter(Admission.status == AdmissionStatus.Waiting).count()

    today = datetime.now(timezone.utc).date()
    expected_discharges_today = (
        admission_query.filter(
            Admission.status == AdmissionStatus.Admitted,
            func.date(Admission.discharge_date) == today,
        ).count()
    )

    occupancy_by_status = [
        {"status": s.value, "count": sum(1 for b in beds if b.status == s)} for s in BedStatus
    ]

    hospitals = db.query(Hospital).all()
    beds_by_hospital = []
    for h in hospitals:
        h_beds = [b for b in beds if b.hospital_id == h.id] if hospital_id is None else beds
        if hospital_id is not None and h.id != hospital_id:
            continue
        beds_by_hospital.append(
            {
                "hospital": h.name,
                "total": len(h_beds),
                "available": sum(1 for b in h_beds if b.status == BedStatus.Available),
                "occupied": sum(1 for b in h_beds if b.status == BedStatus.Occupied),
            }
        )

    ward_query = db.query(Ward)
    if hospital_id is not None:
        ward_query = ward_query.filter(Ward.hospital_id == hospital_id)
    wards = ward_query.all()
    hospital_map = {h.id: h.name for h in hospitals}
    beds_by_ward = []
    for w in wards:
        w_beds = [b for b in beds if b.ward_id == w.id]
        beds_by_ward.append(
            {
                "ward": w.name,
                "hospital": hospital_map.get(w.hospital_id, ""),
                "total": len(w_beds),
                "available": sum(1 for b in w_beds if b.status == BedStatus.Available),
                "occupied": sum(1 for b in w_beds if b.status == BedStatus.Occupied),
            }
        )

    active_query = admission_query.filter(Admission.status.in_([AdmissionStatus.Admitted, AdmissionStatus.Waiting]))
    total_active = active_query.count()
    active_admissions = (
        active_query.order_by(Admission.admission_date.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    bed_by_encounter = {}
    encounter_ids = [a.encounter_id for a in active_admissions]
    if encounter_ids:
        rows = (
            db.query(BedAssignment, Bed)
            .join(Bed, Bed.id == BedAssignment.bed_id)
            .filter(BedAssignment.encounter_id.in_(encounter_ids), BedAssignment.status == BedAssignmentStatus.Active)
            .all()
        )
        for ba, bed in rows:
            bed_by_encounter[ba.encounter_id] = bed

    ward_by_id = {w.id: w for w in db.query(Ward).all()}

    current_admissions = []
    for a in active_admissions:
        bed = bed_by_encounter.get(a.encounter_id)
        ward = ward_by_id.get(bed.ward_id) if bed else None
        current_admissions.append(
            {
                "encounter_id": a.encounter_id,
                "patient_nbr": a.patient_nbr,
                "hospital": hospital_map.get(a.hospital_id, ""),
                "ward": ward.name if ward else None,
                "bed_number": bed.bed_number if bed else None,
                "admission_date": a.admission_date,
                "status": a.status.value,
            }
        )

    transfer_query = db.query(Transfer)
    if hospital_id is not None:
        transfer_query = transfer_query.filter(
            (Transfer.source_hospital_id == hospital_id) | (Transfer.destination_hospital_id == hospital_id)
        )
    transfers = transfer_query.order_by(Transfer.requested_at.desc()).limit(20).all()
    transfers_out = [
        {
            "id": t.id,
            "patient_nbr": t.patient_nbr,
            "source_hospital": hospital_map.get(t.source_hospital_id, ""),
            "destination_hospital": hospital_map.get(t.destination_hospital_id, ""),
            "status": t.status.value,
        }
        for t in transfers
    ]

    return {
        "summary": {
            "total_beds": total_beds,
            "available_beds": available_beds,
            "occupied_beds": occupied_beds,
            "cleaning_beds": cleaning_beds,
            "patients_waiting": patients_waiting,
            "expected_discharges_today": expected_discharges_today,
        },
        "charts": {
            "occupancy_by_status": occupancy_by_status,
            "beds_by_hospital": beds_by_hospital,
            "beds_by_ward": beds_by_ward,
        },
        "current_admissions": current_admissions,
        "_pagination": {"total": total_active, "page": page, "page_size": page_size},
        "transfers": transfers_out,
    }


@router.get("/ward-doctor")
def ward_doctor_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    hospital_id = current_user.hospital_id

    admission_query = db.query(Admission)
    if hospital_id is not None:
        admission_query = admission_query.filter(Admission.hospital_id == hospital_id)

    total_patients = admission_query.filter(Admission.status == AdmissionStatus.Admitted).count()

    today = datetime.now(timezone.utc).date()
    new_admissions_today = admission_query.filter(
        Admission.status == AdmissionStatus.Admitted, func.date(Admission.admission_date) == today
    ).count()
    pending_discharges = admission_query.filter(
        Admission.status == AdmissionStatus.Admitted, Admission.discharge_date.isnot(None), func.date(Admission.discharge_date) <= today
    ).count()

    follow_up_query = (
        db.query(ClinicalRecord)
        .join(Admission, Admission.encounter_id == ClinicalRecord.encounter_id)
        .filter(ClinicalRecord.follow_up_date.isnot(None), ClinicalRecord.follow_up_date <= today, ClinicalRecord.follow_up_completed.is_(False))
    )
    if hospital_id is not None:
        follow_up_query = follow_up_query.filter(Admission.hospital_id == hospital_id)
    pending_follow_ups = follow_up_query.count()

    hospitals = {h.id: h.name for h in db.query(Hospital).all()}
    wards = {w.id: w for w in db.query(Ward).all()}

    active = (
        admission_query.filter(Admission.status == AdmissionStatus.Admitted)
        .order_by(Admission.admission_date.desc())
        .limit(100)
        .all()
    )
    encounter_ids = [a.encounter_id for a in active]
    bed_by_encounter = {}
    if encounter_ids:
        rows = (
            db.query(BedAssignment, Bed)
            .join(Bed, Bed.id == BedAssignment.bed_id)
            .filter(BedAssignment.encounter_id.in_(encounter_ids), BedAssignment.status == BedAssignmentStatus.Active)
            .all()
        )
        for ba, bed in rows:
            bed_by_encounter[ba.encounter_id] = bed

    diag_by_encounter = {}
    if encounter_ids:
        for rec in db.query(ClinicalRecord).filter(ClinicalRecord.encounter_id.in_(encounter_ids)).all():
            diag_by_encounter[rec.encounter_id] = rec.diag_1

    patients = []
    for a in active:
        bed = bed_by_encounter.get(a.encounter_id)
        ward = wards.get(bed.ward_id) if bed else None
        patients.append(
            {
                "encounter_id": a.encounter_id,
                "patient_nbr": a.patient_nbr,
                "hospital": hospitals.get(a.hospital_id, ""),
                "ward": ward.name if ward else None,
                "bed_number": bed.bed_number if bed else None,
                "admission_date": a.admission_date,
                "status": a.status.value,
                "diag_1": diag_by_encounter.get(a.encounter_id),
            }
        )

    return {
        "summary": {
            "total_patients": total_patients,
            "new_admissions_today": new_admissions_today,
            "pending_discharges": pending_discharges,
            "pending_follow_ups": pending_follow_ups,
        },
        "patients": patients,
    }


@router.get("/head-of-quality")
def head_of_quality_dashboard(hospital_id: Optional[int] = None, db: Session = Depends(get_db)):
    admission_query = db.query(Admission)
    if hospital_id is not None:
        admission_query = admission_query.filter(Admission.hospital_id == hospital_id)

    total_admissions = admission_query.count()
    total_discharges = admission_query.filter(Admission.status == AdmissionStatus.Discharged).count()

    bed_query = db.query(Bed)
    if hospital_id is not None:
        bed_query = bed_query.filter(Bed.hospital_id == hospital_id)
    beds = bed_query.all()
    total_beds = len(beds)
    occupied = sum(1 for b in beds if b.status == BedStatus.Occupied)
    bed_occupancy_pct = round((occupied / total_beds) * 100, 1) if total_beds else 0.0

    discharged = admission_query.filter(
        Admission.status == AdmissionStatus.Discharged, Admission.time_in_hospital.isnot(None)
    ).all()
    avg_los = round(sum(a.time_in_hospital for a in discharged) / len(discharged), 1) if discharged else 0.0

    readmitted_count = admission_query.filter(Admission.readmitted == "<30").count()
    readmission_rate_pct = round((readmitted_count / total_admissions) * 100, 1) if total_admissions else 0.0

    transfer_query = db.query(Transfer)
    if hospital_id is not None:
        transfer_query = transfer_query.filter(
            (Transfer.source_hospital_id == hospital_id) | (Transfer.destination_hospital_id == hospital_id)
        )
    total_transfers = transfer_query.count()

    month_expr = func.to_char(Admission.admission_date, "YYYY-MM")
    monthly_admissions_rows = (
        admission_query.filter(Admission.admission_date.isnot(None))
        .with_entities(month_expr.label("month"), func.count(Admission.encounter_id))
        .group_by("month")
        .order_by("month")
        .all()
    )
    monthly_admissions = [{"month": m, "count": c} for m, c in monthly_admissions_rows]

    discharge_month_expr = func.to_char(Admission.discharge_date, "YYYY-MM")
    monthly_discharges_rows = (
        admission_query.filter(Admission.discharge_date.isnot(None))
        .with_entities(discharge_month_expr.label("month"), func.count(Admission.encounter_id))
        .group_by("month")
        .order_by("month")
        .all()
    )
    monthly_discharges = [{"month": m, "count": c} for m, c in monthly_discharges_rows]

    readmission_trend_rows = (
        admission_query.filter(Admission.admission_date.isnot(None))
        .with_entities(
            month_expr.label("month"),
            func.count(Admission.encounter_id).label("total"),
            func.sum((Admission.readmitted == "<30").cast(Integer)).label("readmits"),
        )
        .group_by("month")
        .order_by("month")
        .all()
    )
    readmission_trend = [
        {"month": m, "rate": round(((r or 0) / t) * 100, 1) if t else 0.0} for m, t, r in readmission_trend_rows
    ]

    hospitals = db.query(Hospital).all()
    hospital_comparison = []
    for h in hospitals:
        h_admissions = db.query(Admission).filter(Admission.hospital_id == h.id)
        h_total = h_admissions.count()
        h_beds = [b for b in beds if b.hospital_id == h.id] if hospital_id is None else beds
        h_occupied = sum(1 for b in h_beds if b.status == BedStatus.Occupied)
        h_occ_pct = round((h_occupied / len(h_beds)) * 100, 1) if h_beds else 0.0
        h_discharged = h_admissions.filter(
            Admission.status == AdmissionStatus.Discharged, Admission.time_in_hospital.isnot(None)
        ).all()
        h_avg_los = round(sum(a.time_in_hospital for a in h_discharged) / len(h_discharged), 1) if h_discharged else 0.0
        hospital_comparison.append(
            {"hospital": h.name, "admissions": h_total, "occupancy_pct": h_occ_pct, "avg_los": h_avg_los}
        )

    buckets = [(0, 3), (4, 7), (8, 14), (15, 30), (31, None)]
    bucket_labels = ["0-3 days", "4-7 days", "8-14 days", "15-30 days", "30+ days"]
    los_distribution = []
    los_values = [a.time_in_hospital for a in discharged if a.time_in_hospital is not None]
    for (lo, hi), label in zip(buckets, bucket_labels):
        if hi is None:
            count = sum(1 for v in los_values if v >= lo)
        else:
            count = sum(1 for v in los_values if lo <= v <= hi)
        los_distribution.append({"bucket": label, "count": count})

    return {
        "kpis": {
            "total_admissions": total_admissions,
            "total_discharges": total_discharges,
            "bed_occupancy_pct": bed_occupancy_pct,
            "avg_length_of_stay": avg_los,
            "readmission_rate_pct": readmission_rate_pct,
            "total_transfers": total_transfers,
        },
        "charts": {
            "monthly_admissions": monthly_admissions,
            "monthly_discharges": monthly_discharges,
            "readmission_trend": readmission_trend,
            "hospital_comparison": hospital_comparison,
            "length_of_stay_distribution": los_distribution,
        },
    }


@router.get("/administrator")
def administrator_dashboard(db: Session = Depends(get_db)):
    total_hospitals = db.query(Hospital).count()
    total_users = db.query(User).count()
    total_beds = db.query(Bed).count()
    active_patients = db.query(Admission).filter(Admission.status == AdmissionStatus.Admitted).count()

    hospitals = [
        {"id": h.id, "name": h.name, "region": h.region, "address": h.address, "phone": h.phone}
        for h in db.query(Hospital).order_by(Hospital.name).all()
    ]
    recent_users = [
        {
            "id": u.id,
            "email": u.email,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "role": u.role.value,
            "hospital_id": u.hospital_id,
            "created_at": u.created_at,
        }
        for u in db.query(User).order_by(User.created_at.desc()).limit(10).all()
    ]

    return {
        "summary": {
            "total_hospitals": total_hospitals,
            "total_users": total_users,
            "total_beds": total_beds,
            "active_patients": active_patients,
        },
        "hospitals": hospitals,
        "recent_users": recent_users,
    }
