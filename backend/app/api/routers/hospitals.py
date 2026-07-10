"""Hospital CRUD."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import require_role
from app.db.base import get_db
from app.models.models import Hospital, UserRole
from app.schemas.schemas import HospitalCreate, HospitalRead, HospitalUpdate

router = APIRouter(prefix="/hospitals", tags=["hospitals"])


@router.get("", response_model=List[HospitalRead])
def list_hospitals(db: Session = Depends(get_db)):
    return db.query(Hospital).order_by(Hospital.name).all()


@router.post("", response_model=HospitalRead, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_role(UserRole.administrator))])
def create_hospital(payload: HospitalCreate, db: Session = Depends(get_db)):
    hospital = Hospital(**payload.model_dump())
    db.add(hospital)
    db.commit()
    db.refresh(hospital)
    return hospital


@router.get("/{hospital_id}", response_model=HospitalRead)
def get_hospital(hospital_id: int, db: Session = Depends(get_db)):
    hospital = db.get(Hospital, hospital_id)
    if not hospital:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital not found")
    return hospital


@router.put("/{hospital_id}", response_model=HospitalRead, dependencies=[Depends(require_role(UserRole.administrator))])
def update_hospital(hospital_id: int, payload: HospitalUpdate, db: Session = Depends(get_db)):
    hospital = db.get(Hospital, hospital_id)
    if not hospital:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(hospital, field, value)
    db.commit()
    db.refresh(hospital)
    return hospital


@router.delete("/{hospital_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_role(UserRole.administrator))])
def delete_hospital(hospital_id: int, db: Session = Depends(get_db)):
    hospital = db.get(Hospital, hospital_id)
    if not hospital:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital not found")
    db.delete(hospital)
    db.commit()
    return None
