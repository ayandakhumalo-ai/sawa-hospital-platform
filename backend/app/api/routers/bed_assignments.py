"""Manual bed assignment / release endpoints (used outside the automatic
Waiting->Admitted->Discharged status flow, e.g. reassigning a patient's bed)."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import require_role
from app.db.base import get_db
from app.models.models import Admission, Bed, BedAssignment, BedAssignmentStatus, BedStatus, UserRole
from app.schemas.schemas import BedAssignmentCreate, BedAssignmentRead

router = APIRouter(prefix="/bed-assignments", tags=["bed-assignments"])


@router.post(
    "",
    response_model=BedAssignmentRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(UserRole.bed_manager))],
)
def create_bed_assignment(payload: BedAssignmentCreate, db: Session = Depends(get_db)):
    admission = db.get(Admission, payload.encounter_id)
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")
    bed = db.get(Bed, payload.bed_id)
    if not bed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found")
    if bed.status != BedStatus.Available:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Bed is not available")

    # Release any existing active assignment for this encounter first.
    existing_active = (
        db.query(BedAssignment)
        .filter(BedAssignment.encounter_id == payload.encounter_id, BedAssignment.status == BedAssignmentStatus.Active)
        .first()
    )
    if existing_active:
        existing_active.status = BedAssignmentStatus.Released
        existing_active.released_at = datetime.now(timezone.utc)
        old_bed = db.get(Bed, existing_active.bed_id)
        if old_bed:
            old_bed.status = BedStatus.Available

    bed.status = BedStatus.Occupied
    assignment = BedAssignment(
        encounter_id=payload.encounter_id,
        bed_id=payload.bed_id,
        status=BedAssignmentStatus.Active,
        assigned_at=datetime.now(timezone.utc),
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return assignment


@router.put(
    "/{assignment_id}/release",
    response_model=BedAssignmentRead,
    dependencies=[Depends(require_role(UserRole.bed_manager))],
)
def release_bed_assignment(assignment_id: int, db: Session = Depends(get_db)):
    assignment = db.get(BedAssignment, assignment_id)
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed assignment not found")
    if assignment.status == BedAssignmentStatus.Released:
        return assignment
    assignment.status = BedAssignmentStatus.Released
    assignment.released_at = datetime.now(timezone.utc)
    bed = db.get(Bed, assignment.bed_id)
    if bed:
        bed.status = BedStatus.Available
    db.commit()
    db.refresh(assignment)
    return assignment
