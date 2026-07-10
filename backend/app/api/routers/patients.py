"""Patient lookup endpoints (read-only coordination view; real clinical data comes from CSV import)."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.db.base import get_db
from app.models.models import Admission, Patient
from app.schemas.schemas import AdmissionDetailRead, Page, PatientDetailRead, PatientRead
from app.services.enrichment import high_readmission_risk_patient_nbrs, serialize_admission, serialize_patient

router = APIRouter(prefix="/patients", tags=["patients"])


@router.get("", response_model=Page)
def list_patients(
    hospital_id: Optional[int] = None,
    ward_id: Optional[int] = None,
    search: Optional[str] = Query(default=None, description="Search by patient_nbr"),
    high_readmission_risk_only: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(Patient)
    if hospital_id is not None:
        query = query.filter(Patient.hospital_id == hospital_id)
    if ward_id is not None:
        query = query.filter(Patient.ward_id == ward_id)
    if search:
        search_clauses = []
        if search.isdigit():
            search_clauses.append(Patient.patient_nbr == int(search))
        search_clauses.append(Patient.race.ilike(f"%{search}%"))
        query = query.filter(or_(*search_clauses))

    if high_readmission_risk_only:
        risky_subquery = (
            db.query(Admission.patient_nbr).filter(Admission.readmitted == "<30").distinct().subquery()
        )
        query = query.filter(Patient.patient_nbr.in_(risky_subquery))

    total = query.count()
    items = (
        query.order_by(Patient.patient_nbr)
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    risky = high_readmission_risk_patient_nbrs(db, [p.patient_nbr for p in items])
    return Page(
        items=[PatientRead(**serialize_patient(i, high_risk=i.patient_nbr in risky)) for i in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{patient_nbr}", response_model=PatientDetailRead)
def get_patient(patient_nbr: int, db: Session = Depends(get_db)):
    patient = (
        db.query(Patient)
        .options(joinedload(Patient.admissions).joinedload(Admission.clinical_record))
        .filter(Patient.patient_nbr == patient_nbr)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    risky = high_readmission_risk_patient_nbrs(db, [patient_nbr])
    return PatientDetailRead(
        **serialize_patient(patient, high_risk=patient_nbr in risky),
        admissions=[AdmissionDetailRead(**serialize_admission(db, a)) for a in patient.admissions],
    )
