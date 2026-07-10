"""Bed CRUD (filter by ward_id, hospital_id, status)."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import require_role
from app.db.base import get_db
from app.models.models import Bed, BedStatus, UserRole
from app.schemas.schemas import BedCreate, BedRead, BedUpdate

router = APIRouter(prefix="/beds", tags=["beds"])


def _serialize_bed(bed: Bed) -> BedRead:
    return BedRead(
        id=bed.id,
        ward_id=bed.ward_id,
        hospital_id=bed.hospital_id,
        bed_number=bed.bed_number,
        status=bed.status,
        created_at=bed.created_at,
        ward=bed.ward.name if bed.ward else None,
        hospital=bed.hospital.name if bed.hospital else None,
    )


@router.get("", response_model=List[BedRead])
def list_beds(
    ward_id: Optional[int] = None,
    hospital_id: Optional[int] = None,
    status_filter: Optional[BedStatus] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Bed)
    if ward_id is not None:
        query = query.filter(Bed.ward_id == ward_id)
    if hospital_id is not None:
        query = query.filter(Bed.hospital_id == hospital_id)
    if status_filter is not None:
        query = query.filter(Bed.status == status_filter)
    items = query.order_by(Bed.bed_number).all()
    return [_serialize_bed(b) for b in items]


@router.post("", response_model=BedRead, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_role(UserRole.administrator, UserRole.bed_manager))])
def create_bed(payload: BedCreate, db: Session = Depends(get_db)):
    bed = Bed(**payload.model_dump())
    db.add(bed)
    db.commit()
    db.refresh(bed)
    return _serialize_bed(bed)


@router.get("/{bed_id}", response_model=BedRead)
def get_bed(bed_id: int, db: Session = Depends(get_db)):
    bed = db.get(Bed, bed_id)
    if not bed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found")
    return _serialize_bed(bed)


@router.put("/{bed_id}", response_model=BedRead, dependencies=[Depends(require_role(UserRole.administrator, UserRole.bed_manager))])
def update_bed(bed_id: int, payload: BedUpdate, db: Session = Depends(get_db)):
    bed = db.get(Bed, bed_id)
    if not bed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(bed, field, value)
    db.commit()
    db.refresh(bed)
    return _serialize_bed(bed)


@router.delete("/{bed_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_role(UserRole.administrator))])
def delete_bed(bed_id: int, db: Session = Depends(get_db)):
    bed = db.get(Bed, bed_id)
    if not bed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found")
    db.delete(bed)
    db.commit()
    return None
