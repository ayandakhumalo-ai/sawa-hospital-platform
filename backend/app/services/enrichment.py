"""Builds the frontend-facing flattened read models (resolved hospital/ward/bed
names, flattened clinical fields) shared by the patients/admissions/transfers routers."""
from typing import Iterable, Optional, Set

from sqlalchemy.orm import Session

from app.models.models import Admission, Bed, BedAssignment, Patient, Ward


def high_readmission_risk_patient_nbrs(db: Session, patient_nbrs: Iterable[int]) -> Set[int]:
    """A patient is flagged high-risk if any of their past admissions was a
    readmission within 30 days (the dataset's own 'readmitted' indicator)."""
    patient_nbrs = list(patient_nbrs)
    if not patient_nbrs:
        return set()
    rows = (
        db.query(Admission.patient_nbr)
        .filter(Admission.patient_nbr.in_(patient_nbrs), Admission.readmitted == "<30")
        .distinct()
        .all()
    )
    return {r[0] for r in rows}


def _current_ward_and_bed(db: Session, encounter_id: int) -> tuple[Optional[str], Optional[str]]:
    assignment = (
        db.query(BedAssignment)
        .filter(BedAssignment.encounter_id == encounter_id)
        .order_by(BedAssignment.assigned_at.desc())
        .first()
    )
    if not assignment:
        return None, None
    bed = db.get(Bed, assignment.bed_id)
    if not bed:
        return None, None
    ward = db.get(Ward, bed.ward_id)
    return (ward.name if ward else None), bed.bed_number


def serialize_admission(db: Session, admission: Admission) -> dict:
    ward, bed_number = _current_ward_and_bed(db, admission.encounter_id)
    record = admission.clinical_record
    return {
        "encounter_id": admission.encounter_id,
        "patient_nbr": admission.patient_nbr,
        "hospital_id": admission.hospital_id,
        "hospital": admission.hospital.name if admission.hospital else None,
        "ward_id": None,
        "ward": ward,
        "bed_number": bed_number,
        "admission_type_id": admission.admission_type_id,
        "discharge_disposition_id": admission.discharge_disposition_id,
        "admission_source_id": admission.admission_source_id,
        "time_in_hospital": admission.time_in_hospital,
        "readmitted": admission.readmitted,
        "admission_date": admission.admission_date,
        "discharge_date": admission.discharge_date,
        "status": admission.status,
        "created_at": admission.created_at,
        "diag_1": record.diag_1 if record else None,
        "diag_2": record.diag_2 if record else None,
        "diag_3": record.diag_3 if record else None,
        "num_lab_procedures": record.num_lab_procedures if record else None,
        "num_medications": record.num_medications if record else None,
        "number_outpatient": record.number_outpatient if record else None,
        "number_emergency": record.number_emergency if record else None,
        "number_inpatient": record.number_inpatient if record else None,
        "A1Cresult": record.A1Cresult if record else None,
        "insulin": record.insulin if record else None,
        "diabetesMed": record.diabetesMed if record else None,
        "clinical_notes": record.clinical_notes if record else None,
        "discharge_summary": record.discharge_summary if record else None,
        "follow_up_date": record.follow_up_date if record else None,
        "follow_up_completed": record.follow_up_completed if record else False,
    }


def serialize_patient(patient: Patient, high_risk: bool = False) -> dict:
    return {
        "patient_nbr": patient.patient_nbr,
        "race": patient.race,
        "gender": patient.gender,
        "age": patient.age,
        "hospital_id": patient.hospital_id,
        "hospital": patient.hospital.name if patient.hospital else None,
        "ward_id": patient.ward_id,
        "ward": patient.ward.name if patient.ward else None,
        "created_at": patient.created_at,
        "high_readmission_risk": high_risk,
    }
