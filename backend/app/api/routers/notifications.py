"""Notification listing/read endpoints, scoped by the current user's role/hospital."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.base import get_db
from app.models.models import Notification, User, UserRole
from app.schemas.schemas import NotificationRead

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=List[NotificationRead])
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Notification)
    if current_user.role != UserRole.administrator:
        role_filters = [Notification.recipient_role == current_user.role, Notification.user_id == current_user.id]
        query = query.filter(or_(*role_filters))
        if current_user.hospital_id is not None:
            query = query.filter(
                or_(Notification.hospital_id == current_user.hospital_id, Notification.hospital_id.is_(None))
            )
    return query.order_by(Notification.created_at.desc()).limit(200).all()


@router.put("/{notification_id}/read", response_model=NotificationRead)
def mark_notification_read(notification_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    notification = db.get(Notification, notification_id)
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification
