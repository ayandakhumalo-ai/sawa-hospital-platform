"""Shared bed-release logic used wherever an admission stops occupying a bed
(discharge, transfer to another hospital)."""
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.models import Bed, BedAssignment, BedAssignmentStatus, BedStatus


def release_active_bed(db: Session, encounter_id: int) -> None:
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
