"""Inter-hospital transfer requests. Creating a transfer creates a Notification
and, if it references an active admission, discharges that admission at the
source hospital and releases its bed -- a patient can't be simultaneously
admitted at the source and transferred out."""
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import require_role
from app.db.base import get_db
from app.models.models import Admission, AdmissionStatus, Hospital, Transfer, TransferStatus, UserRole
from app.schemas.schemas import TransferCreate, TransferRead, TransferStatusUpdate
from app.services.bed_service import release_active_bed
from app.services.notification_service import notify_transfer_created

router = APIRouter(prefix="/transfers", tags=["transfers"])


def _serialize_transfer(db: Session, transfer: Transfer) -> TransferRead:
    source = db.get(Hospital, transfer.source_hospital_id)
    destination = db.get(Hospital, transfer.destination_hospital_id)
    return TransferRead(
        id=transfer.id,
        patient_nbr=transfer.patient_nbr,
        encounter_id=transfer.encounter_id,
        source_hospital_id=transfer.source_hospital_id,
        source_hospital=source.name if source else None,
        destination_hospital_id=transfer.destination_hospital_id,
        destination_hospital=destination.name if destination else None,
        reason=transfer.reason,
        status=transfer.status,
        requested_at=transfer.requested_at,
        updated_at=transfer.updated_at,
    )


@router.get("", response_model=List[TransferRead])
def list_transfers(
    hospital_id: Optional[int] = None,
    status_filter: Optional[TransferStatus] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Transfer)
    if hospital_id is not None:
        query = query.filter(
            (Transfer.source_hospital_id == hospital_id) | (Transfer.destination_hospital_id == hospital_id)
        )
    if status_filter is not None:
        query = query.filter(Transfer.status == status_filter)
    items = query.order_by(Transfer.requested_at.desc()).all()
    return [_serialize_transfer(db, t) for t in items]


@router.post(
    "",
    response_model=TransferRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(UserRole.bed_manager, UserRole.ward_doctor))],
)
def create_transfer(payload: TransferCreate, db: Session = Depends(get_db)):
    transfer = Transfer(**payload.model_dump())
    db.add(transfer)

    if transfer.encounter_id is not None:
        admission = db.get(Admission, transfer.encounter_id)
        if admission and admission.status == AdmissionStatus.Admitted:
            release_active_bed(db, admission.encounter_id)
            admission.status = AdmissionStatus.Discharged
            admission.discharge_date = datetime.now(timezone.utc)

    db.commit()
    db.refresh(transfer)
    notify_transfer_created(
        db, transfer.id, transfer.patient_nbr, transfer.source_hospital_id, transfer.destination_hospital_id
    )
    return _serialize_transfer(db, transfer)


@router.put(
    "/{transfer_id}/status",
    response_model=TransferRead,
    dependencies=[Depends(require_role(UserRole.bed_manager))],
)
def update_transfer_status(transfer_id: int, payload: TransferStatusUpdate, db: Session = Depends(get_db)):
    transfer = db.get(Transfer, transfer_id)
    if not transfer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transfer not found")
    transfer.status = payload.status
    db.commit()
    db.refresh(transfer)
    return _serialize_transfer(db, transfer)
