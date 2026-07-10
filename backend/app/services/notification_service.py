"""Helper functions to create Notification rows for key coordination events."""
from typing import Optional

from sqlalchemy.orm import Session

from app.models.models import Notification, UserRole


def create_notification(
    db: Session,
    title: str,
    message: str,
    notif_type: str,
    recipient_role: Optional[UserRole] = None,
    hospital_id: Optional[int] = None,
    user_id: Optional[int] = None,
    related_encounter_id: Optional[int] = None,
    commit: bool = True,
) -> Notification:
    notification = Notification(
        title=title,
        message=message,
        notif_type=notif_type,
        recipient_role=recipient_role,
        hospital_id=hospital_id,
        user_id=user_id,
        related_encounter_id=related_encounter_id,
    )
    db.add(notification)
    if commit:
        db.commit()
        db.refresh(notification)
    return notification


def notify_admission(db: Session, encounter_id: int, patient_nbr: int, hospital_id: Optional[int], ward_name: str = "", commit: bool = True) -> Notification:
    return create_notification(
        db,
        title="Patient Admitted",
        message=f"Patient {patient_nbr} (encounter {encounter_id}) was admitted"
        + (f" to {ward_name}" if ward_name else "") + ".",
        notif_type="admission",
        recipient_role=UserRole.bed_manager,
        hospital_id=hospital_id,
        related_encounter_id=encounter_id,
        commit=commit,
    )


def notify_consultation(db: Session, encounter_id: int, patient_nbr: int, hospital_id: Optional[int], commit: bool = True) -> Notification:
    return create_notification(
        db,
        title="New Consultation",
        message=f"Patient {patient_nbr} (encounter {encounter_id}) was registered and is waiting for a bed.",
        notif_type="consultation",
        recipient_role=UserRole.bed_manager,
        hospital_id=hospital_id,
        related_encounter_id=encounter_id,
        commit=commit,
    )


def notify_follow_up_due(db: Session, encounter_id: int, patient_nbr: int, hospital_id: Optional[int], commit: bool = True) -> Notification:
    return create_notification(
        db,
        title="Follow-up Due",
        message=f"Patient {patient_nbr} (encounter {encounter_id}) has a follow-up due.",
        notif_type="follow_up_due",
        recipient_role=UserRole.ward_doctor,
        hospital_id=hospital_id,
        related_encounter_id=encounter_id,
        commit=commit,
    )


def notify_discharge(db: Session, encounter_id: int, patient_nbr: int, hospital_id: Optional[int], commit: bool = True) -> Notification:
    return create_notification(
        db,
        title="Patient Discharged",
        message=f"Patient {patient_nbr} (encounter {encounter_id}) was discharged and their bed is now available.",
        notif_type="discharge",
        recipient_role=UserRole.bed_manager,
        hospital_id=hospital_id,
        related_encounter_id=encounter_id,
        commit=commit,
    )


def notify_bed_available(db: Session, bed_id: int, hospital_id: Optional[int], bed_number: str = "", commit: bool = True) -> Notification:
    return create_notification(
        db,
        title="Bed Available",
        message=f"Bed {bed_number or bed_id} is now available.",
        notif_type="bed_available",
        recipient_role=UserRole.bed_manager,
        hospital_id=hospital_id,
        commit=commit,
    )


def notify_transfer_created(db: Session, transfer_id: int, patient_nbr: int, source_hospital_id: int, destination_hospital_id: int, commit: bool = True) -> Notification:
    return create_notification(
        db,
        title="Transfer Requested",
        message=f"A transfer for patient {patient_nbr} has been requested (transfer #{transfer_id}).",
        notif_type="transfer",
        recipient_role=UserRole.bed_manager,
        hospital_id=destination_hospital_id,
        commit=commit,
    )
