"""Global search across patients, encounters, hospitals, wards, and beds."""
from typing import List

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.models import Admission, Bed, Hospital, Patient, Ward

router = APIRouter(prefix="/search", tags=["search"])


class SearchResult(BaseModel):
    type: str
    id: str
    label: str
    subtitle: str = ""
    deep_link: str


@router.get("", response_model=List[SearchResult])
def search(q: str = Query(min_length=1), db: Session = Depends(get_db)):
    results: List[SearchResult] = []

    if q.isdigit():
        q_int = int(q)
        for patient in db.query(Patient).filter(Patient.patient_nbr == q_int).limit(5):
            results.append(
                SearchResult(
                    type="patient",
                    id=str(patient.patient_nbr),
                    label=f"Patient {patient.patient_nbr}",
                    subtitle=f"{patient.gender or ''} {patient.age or ''}".strip(),
                    deep_link=f"/patients/{patient.patient_nbr}",
                )
            )
        for admission in db.query(Admission).filter(Admission.encounter_id == q_int).limit(5):
            results.append(
                SearchResult(
                    type="encounter",
                    id=str(admission.encounter_id),
                    label=f"Encounter {admission.encounter_id}",
                    subtitle=f"Patient {admission.patient_nbr} - {admission.status.value}",
                    deep_link=f"/admissions/{admission.encounter_id}",
                )
            )

    like = f"%{q}%"
    for hospital in db.query(Hospital).filter(Hospital.name.ilike(like)).limit(5):
        results.append(
            SearchResult(
                type="hospital",
                id=str(hospital.id),
                label=hospital.name,
                subtitle=hospital.region or "",
                deep_link=f"/hospitals/{hospital.id}",
            )
        )
    for ward in db.query(Ward).filter(Ward.name.ilike(like)).limit(5):
        results.append(
            SearchResult(
                type="ward",
                id=str(ward.id),
                label=ward.name,
                subtitle=f"Hospital #{ward.hospital_id}",
                deep_link=f"/wards/{ward.id}",
            )
        )
    for bed in db.query(Bed).filter(Bed.bed_number.ilike(like)).limit(5):
        results.append(
            SearchResult(
                type="bed",
                id=str(bed.id),
                label=f"Bed {bed.bed_number}",
                subtitle=f"Ward #{bed.ward_id} - {bed.status.value}",
                deep_link=f"/beds/{bed.id}",
            )
        )

    return results[:25]
