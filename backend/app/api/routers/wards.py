"""Ward CRUD (filter by department_id, hospital_id)."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import require_role
from app.db.base import get_db
from app.models.models import Ward, UserRole
from app.schemas.schemas import WardCreate, WardRead, WardUpdate

router = APIRouter(prefix="/wards", tags=["wards"])


@router.get("", response_model=List[WardRead])
def list_wards(
    department_id: Optional[int] = None,
    hospital_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Ward)
    if department_id is not None:
        query = query.filter(Ward.department_id == department_id)
    if hospital_id is not None:
        query = query.filter(Ward.hospital_id == hospital_id)
    return query.order_by(Ward.name).all()


@router.post("", response_model=WardRead, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_role(UserRole.administrator))])
def create_ward(payload: WardCreate, db: Session = Depends(get_db)):
    ward = Ward(**payload.model_dump())
    db.add(ward)
    db.commit()
    db.refresh(ward)
    return ward


@router.get("/{ward_id}", response_model=WardRead)
def get_ward(ward_id: int, db: Session = Depends(get_db)):
    ward = db.get(Ward, ward_id)
    if not ward:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ward not found")
    return ward


@router.put("/{ward_id}", response_model=WardRead, dependencies=[Depends(require_role(UserRole.administrator))])
def update_ward(ward_id: int, payload: WardUpdate, db: Session = Depends(get_db)):
    ward = db.get(Ward, ward_id)
    if not ward:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ward not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(ward, field, value)
    db.commit()
    db.refresh(ward)
    return ward


@router.delete("/{ward_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_role(UserRole.administrator))])
def delete_ward(ward_id: int, db: Session = Depends(get_db)):
    ward = db.get(Ward, ward_id)
    if not ward:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ward not found")
    db.delete(ward)
    db.commit()
    return None
