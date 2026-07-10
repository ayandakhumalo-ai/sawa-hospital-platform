"""Admission (encounter) endpoints, including the Waiting -> Admitted -> Discharged
status workflow that drives bed assignment/release."""
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.security import require_role
from app.db.base import get_db
from app.models.models import (
    Admission,
    AdmissionStatus,
    Bed,
    BedAssignment,
    BedAssignmentStatus,
    BedStatus,
    ClinicalRecord,
    Notification,
    Patient,
    UserRole,
    Ward,
)
from app.schemas.schemas import (
    AdmissionCreate,
    AdmissionDetailRead,
    AdmissionRead,
    AdmissionStatusUpdate,
    ClinicalNotesUpdate,
    DischargeUpdate,
    FollowUpUpdate,
    Page,
)
from app.services.enrichment import serialize_admission
from app.services.notification_service import notify_admission, notify_consultation, notify_discharge, notify_follow_up_due

router = APIRouter(prefix="/admissions", tags=["admissions"])


def _release_active_bed(db: Session, encounter_id: int) -> None:
    active_assignment = (
        db.query(BedAssignment)
        .filter(BedAssignment.encounter_id == encounter_id, BedAssignment.status == BedAssignmentStatus.Active)
        .first()
    )
    if active_assignment:
        active_assignment.status = BedAssignmentStatus.Released
        active_assignment.released_at = datetime.now(timezone.utc)
        bed = db.get(Bed, active_assignment.bed_id)
        if bed:
            bed.status = BedStatus.Available


@router.post(
    "",
    response_model=AdmissionDetailRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(UserRole.bed_manager, UserRole.ward_doctor))],
)
def create_admission(payload: AdmissionCreate, db: Session = Depends(get_db)):
    """Registers a new patient consultation. Reuses an existing patient (via
    patient_nbr) or creates one inline from the supplied demographics, then
    opens a new admission in Waiting status."""
    if payload.patient_nbr is not None:
        patient = db.get(Patient, payload.patient_nbr)
        if not patient:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    else:
        next_patient_nbr = (db.query(func.max(Patient.patient_nbr)).scalar() or 0) + 1
        patient = Patient(
            patient_nbr=next_patient_nbr,
            race=payload.race,
            gender=payload.gender,
            age=payload.age,
            hospital_id=payload.hospital_id,
        )
        db.add(patient)
        db.flush()

    next_encounter_id = (db.query(func.max(Admission.encounter_id)).scalar() or 0) + 1
    admission = Admission(
        encounter_id=next_encounter_id,
        patient_nbr=patient.patient_nbr,
        hospital_id=payload.hospital_id,
        admission_type_id=payload.admission_type_id,
        admission_source_id=payload.admission_source_id,
        readmitted="NO",
        admission_date=datetime.now(timezone.utc),
        status=AdmissionStatus.Waiting,
    )
    db.add(admission)
    db.flush()

    if payload.reason:
        db.add(ClinicalRecord(encounter_id=admission.encounter_id, clinical_notes=payload.reason))

    db.commit()
    db.refresh(admission)
    notify_consultation(db, admission.encounter_id, admission.patient_nbr, admission.hospital_id)
    return AdmissionDetailRead(**serialize_admission(db, admission))


@router.get(
    "/follow-ups/due",
    response_model=list[AdmissionRead],
)
def list_due_follow_ups(
    hospital_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    """Discharged admissions whose follow-up date has arrived (or passed) and
    hasn't been marked complete yet -- surfaced for ward doctors to action."""
    query = (
        db.query(Admission)
        .join(ClinicalRecord, ClinicalRecord.encounter_id == Admission.encounter_id)
        .options(joinedload(Admission.clinical_record))
        .filter(
            ClinicalRecord.follow_up_date.isnot(None),
            ClinicalRecord.follow_up_date <= date.today(),
            ClinicalRecord.follow_up_completed.is_(False),
        )
    )
    if hospital_id is not None:
        query = query.filter(Admission.hospital_id == hospital_id)
    items = query.order_by(ClinicalRecord.follow_up_date.asc()).all()

    for admission in items:
        already_notified = (
            db.query(Notification)
            .filter(Notification.notif_type == "follow_up_due", Notification.related_encounter_id == admission.encounter_id)
            .first()
        )
        if not already_notified:
            notify_follow_up_due(db, admission.encounter_id, admission.patient_nbr, admission.hospital_id)

    return [AdmissionRead(**serialize_admission(db, a)) for a in items]


@router.get("", response_model=Page)
def list_admissions(
    hospital_id: Optional[int] = None,
    ward_id: Optional[int] = None,
    status_filter: Optional[AdmissionStatus] = Query(default=None, alias="status"),
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(Admission)
    if hospital_id is not None:
        query = query.filter(Admission.hospital_id == hospital_id)
    if ward_id is not None:
        query = query.join(
            BedAssignment, BedAssignment.encounter_id == Admission.encounter_id
        ).join(Bed, Bed.id == BedAssignment.bed_id).filter(Bed.ward_id == ward_id)
    if status_filter is not None:
        query = query.filter(Admission.status == status_filter)
    if date_from is not None:
        query = query.filter(Admission.admission_date >= date_from)
    if date_to is not None:
        query = query.filter(Admission.admission_date <= date_to)
    total = query.distinct().count()
    items = (
        query.order_by(Admission.admission_date.desc())
        .distinct()
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return Page(
        items=[AdmissionRead(**serialize_admission(db, i)) for i in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{encounter_id}", response_model=AdmissionDetailRead)
def get_admission(encounter_id: int, db: Session = Depends(get_db)):
    admission = (
        db.query(Admission)
        .options(joinedload(Admission.clinical_record))
        .filter(Admission.encounter_id == encounter_id)
        .first()
    )
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")
    return AdmissionDetailRead(**serialize_admission(db, admission))


@router.put(
    "/{encounter_id}/status",
    response_model=AdmissionRead,
    dependencies=[Depends(require_role(UserRole.bed_manager, UserRole.ward_doctor))],
)
def update_admission_status(encounter_id: int, payload: AdmissionStatusUpdate, ward_id: Optional[int] = None, db: Session = Depends(get_db)):
    admission = db.get(Admission, encounter_id)
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")

    new_status = payload.status
    old_status = admission.status

    if old_status == new_status:
        return AdmissionRead(**serialize_admission(db, admission))

    if old_status == AdmissionStatus.Waiting and new_status == AdmissionStatus.Admitted:
        if ward_id is None:
            # fall back to any ward in the patient's hospital
            target_ward = (
                db.query(Ward)
                .filter(Ward.hospital_id == admission.hospital_id)
                .first()
            )
        else:
            target_ward = db.get(Ward, ward_id)
        if not target_ward:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No target ward available/specified")

        free_bed = (
            db.query(Bed)
            .filter(Bed.ward_id == target_ward.id, Bed.status == BedStatus.Available)
            .first()
        )
        if not free_bed:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="No free bed available in target ward")

        free_bed.status = BedStatus.Occupied
        bed_assignment = BedAssignment(
            encounter_id=admission.encounter_id,
            bed_id=free_bed.id,
            status=BedAssignmentStatus.Active,
            assigned_at=datetime.now(timezone.utc),
        )
        db.add(bed_assignment)

        patient = db.get(Patient, admission.patient_nbr)
        if patient:
            patient.ward_id = target_ward.id

        admission.status = AdmissionStatus.Admitted
        if not admission.admission_date:
            admission.admission_date = datetime.now(timezone.utc)

        db.commit()
        notify_admission(db, admission.encounter_id, admission.patient_nbr, admission.hospital_id, target_ward.name)
        db.refresh(admission)
        return AdmissionRead(**serialize_admission(db, admission))

    if old_status == AdmissionStatus.Admitted and new_status == AdmissionStatus.Discharged:
        _release_active_bed(db, admission.encounter_id)

        admission.status = AdmissionStatus.Discharged
        admission.discharge_date = datetime.now(timezone.utc)

        db.commit()
        notify_discharge(db, admission.encounter_id, admission.patient_nbr, admission.hospital_id)
        db.refresh(admission)
        return AdmissionRead(**serialize_admission(db, admission))

    # Any other transition (e.g. direct Waiting -> Discharged) is allowed as a plain status change.
    admission.status = new_status
    db.commit()
    db.refresh(admission)
    return AdmissionRead(**serialize_admission(db, admission))


@router.put(
    "/{encounter_id}/clinical-notes",
    response_model=AdmissionDetailRead,
    dependencies=[Depends(require_role(UserRole.ward_doctor))],
)
def update_clinical_notes(encounter_id: int, payload: ClinicalNotesUpdate, db: Session = Depends(get_db)):
    admission = db.query(Admission).options(joinedload(Admission.clinical_record)).filter(Admission.encounter_id == encounter_id).first()
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")
    record = admission.clinical_record
    if not record:
        record = ClinicalRecord(encounter_id=encounter_id)
        db.add(record)
    record.clinical_notes = payload.notes
    db.commit()
    db.refresh(admission)
    return AdmissionRead(**serialize_admission(db, admission))


@router.put(
    "/{encounter_id}/discharge",
    response_model=AdmissionDetailRead,
    dependencies=[Depends(require_role(UserRole.ward_doctor))],
)
def update_discharge_summary(encounter_id: int, payload: DischargeUpdate, db: Session = Depends(get_db)):
    """Completes the discharge workflow in one action: releases the bed (if
    admitted), marks the admission Discharged, and records the summary and
    an optional follow-up date."""
    admission = db.query(Admission).options(joinedload(Admission.clinical_record)).filter(Admission.encounter_id == encounter_id).first()
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")
    record = admission.clinical_record
    if not record:
        record = ClinicalRecord(encounter_id=encounter_id)
        db.add(record)
    record.discharge_summary = payload.discharge_summary
    if payload.follow_up_date is not None:
        record.follow_up_date = payload.follow_up_date
        record.follow_up_completed = False

    was_admitted = admission.status == AdmissionStatus.Admitted
    if admission.status != AdmissionStatus.Discharged:
        if was_admitted:
            _release_active_bed(db, encounter_id)
        admission.status = AdmissionStatus.Discharged
        admission.discharge_date = datetime.now(timezone.utc)

    db.commit()
    if was_admitted:
        notify_discharge(db, admission.encounter_id, admission.patient_nbr, admission.hospital_id)
    db.refresh(admission)
    return AdmissionRead(**serialize_admission(db, admission))


@router.put(
    "/{encounter_id}/follow-up",
    response_model=AdmissionDetailRead,
    dependencies=[Depends(require_role(UserRole.ward_doctor))],
)
def update_follow_up(encounter_id: int, payload: FollowUpUpdate, db: Session = Depends(get_db)):
    admission = db.query(Admission).options(joinedload(Admission.clinical_record)).filter(Admission.encounter_id == encounter_id).first()
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")
    record = admission.clinical_record
    if not record:
        record = ClinicalRecord(encounter_id=encounter_id)
        db.add(record)
    if payload.follow_up_date is not None or "follow_up_date" in payload.model_fields_set:
        record.follow_up_date = payload.follow_up_date
    if payload.follow_up_completed is not None:
        record.follow_up_completed = payload.follow_up_completed
    db.commit()
    db.refresh(admission)
    return AdmissionDetailRead(**serialize_admission(db, admission))
