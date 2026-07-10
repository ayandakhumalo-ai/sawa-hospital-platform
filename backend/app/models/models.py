"""SQLAlchemy ORM models for the SAWA Smart Hospital Coordination Platform.

This backend coordinates operational data (beds, admissions, transfers) across
a hospital group. It is NOT an EMR replacement - real clinical/patient data is
imported from the UCI diabetes dataset via the CSV import service.
"""
import enum
from datetime import datetime, date
from typing import Optional, List

from sqlalchemy import (
    BigInteger,
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------
class UserRole(str, enum.Enum):
    administrator = "administrator"
    bed_manager = "bed_manager"
    ward_doctor = "ward_doctor"
    head_of_quality = "head_of_quality"


class BedStatus(str, enum.Enum):
    Available = "Available"
    Occupied = "Occupied"
    Cleaning = "Cleaning"
    Maintenance = "Maintenance"
    Reserved = "Reserved"


class AdmissionStatus(str, enum.Enum):
    Waiting = "Waiting"
    Admitted = "Admitted"
    Discharged = "Discharged"


class BedAssignmentStatus(str, enum.Enum):
    Active = "Active"
    Released = "Released"


class TransferStatus(str, enum.Enum):
    Pending = "Pending"
    Approved = "Approved"
    Rejected = "Rejected"
    Completed = "Completed"


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    first_name: Mapped[str] = mapped_column(String(255), nullable=False)
    last_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole, name="user_role"), nullable=False)
    hospital_id: Mapped[Optional[int]] = mapped_column(ForeignKey("hospitals.id"), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    hospital: Mapped[Optional["Hospital"]] = relationship(back_populates="users")


# ---------------------------------------------------------------------------
# Hospital / Department / Ward / Bed
# ---------------------------------------------------------------------------
class Hospital(Base):
    __tablename__ = "hospitals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    region: Mapped[Optional[str]] = mapped_column(String(255))
    address: Mapped[Optional[str]] = mapped_column(String(500))
    phone: Mapped[Optional[str]] = mapped_column(String(50))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    departments: Mapped[List["Department"]] = relationship(back_populates="hospital", cascade="all, delete-orphan")
    wards: Mapped[List["Ward"]] = relationship(back_populates="hospital")
    beds: Mapped[List["Bed"]] = relationship(back_populates="hospital")
    users: Mapped[List["User"]] = relationship(back_populates="hospital")


class Department(Base):
    __tablename__ = "departments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    hospital_id: Mapped[int] = mapped_column(ForeignKey("hospitals.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    hospital: Mapped["Hospital"] = relationship(back_populates="departments")
    wards: Mapped[List["Ward"]] = relationship(back_populates="department", cascade="all, delete-orphan")


class Ward(Base):
    __tablename__ = "wards"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    department_id: Mapped[int] = mapped_column(ForeignKey("departments.id"), nullable=False)
    hospital_id: Mapped[int] = mapped_column(ForeignKey("hospitals.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    department: Mapped["Department"] = relationship(back_populates="wards")
    hospital: Mapped["Hospital"] = relationship(back_populates="wards")
    beds: Mapped[List["Bed"]] = relationship(back_populates="ward", cascade="all, delete-orphan")


class Bed(Base):
    __tablename__ = "beds"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    ward_id: Mapped[int] = mapped_column(ForeignKey("wards.id"), nullable=False)
    hospital_id: Mapped[int] = mapped_column(ForeignKey("hospitals.id"), nullable=False)
    bed_number: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[BedStatus] = mapped_column(Enum(BedStatus, name="bed_status"), default=BedStatus.Available, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    ward: Mapped["Ward"] = relationship(back_populates="beds")
    hospital: Mapped["Hospital"] = relationship(back_populates="beds")


# ---------------------------------------------------------------------------
# Patient / Admission / ClinicalRecord (populated by CSV import)
# ---------------------------------------------------------------------------
class Patient(Base):
    __tablename__ = "patients"

    patient_nbr: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    race: Mapped[Optional[str]] = mapped_column(String(100))
    gender: Mapped[Optional[str]] = mapped_column(String(50))
    age: Mapped[Optional[str]] = mapped_column(String(20))
    hospital_id: Mapped[Optional[int]] = mapped_column(ForeignKey("hospitals.id"), nullable=True)
    ward_id: Mapped[Optional[int]] = mapped_column(ForeignKey("wards.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    hospital: Mapped[Optional["Hospital"]] = relationship()
    ward: Mapped[Optional["Ward"]] = relationship()
    admissions: Mapped[List["Admission"]] = relationship(back_populates="patient", cascade="all, delete-orphan")


class Admission(Base):
    __tablename__ = "admissions"

    encounter_id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    patient_nbr: Mapped[int] = mapped_column(ForeignKey("patients.patient_nbr"), nullable=False, index=True)
    hospital_id: Mapped[Optional[int]] = mapped_column(ForeignKey("hospitals.id"), nullable=True)
    admission_type_id: Mapped[Optional[int]] = mapped_column(Integer)
    discharge_disposition_id: Mapped[Optional[int]] = mapped_column(Integer)
    admission_source_id: Mapped[Optional[int]] = mapped_column(Integer)
    time_in_hospital: Mapped[Optional[int]] = mapped_column(Integer)
    readmitted: Mapped[Optional[str]] = mapped_column(String(10))
    admission_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    discharge_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[AdmissionStatus] = mapped_column(
        Enum(AdmissionStatus, name="admission_status"), default=AdmissionStatus.Waiting, nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    patient: Mapped["Patient"] = relationship(back_populates="admissions")
    hospital: Mapped[Optional["Hospital"]] = relationship()
    clinical_record: Mapped[Optional["ClinicalRecord"]] = relationship(
        back_populates="admission", uselist=False, cascade="all, delete-orphan"
    )
    bed_assignments: Mapped[List["BedAssignment"]] = relationship(back_populates="admission", cascade="all, delete-orphan")


class ClinicalRecord(Base):
    __tablename__ = "clinical_records"

    encounter_id: Mapped[int] = mapped_column(ForeignKey("admissions.encounter_id"), primary_key=True)
    diag_1: Mapped[Optional[str]] = mapped_column(String(20))
    diag_2: Mapped[Optional[str]] = mapped_column(String(20))
    diag_3: Mapped[Optional[str]] = mapped_column(String(20))
    num_lab_procedures: Mapped[Optional[int]] = mapped_column(Integer)
    num_medications: Mapped[Optional[int]] = mapped_column(Integer)
    number_outpatient: Mapped[Optional[int]] = mapped_column(Integer)
    number_emergency: Mapped[Optional[int]] = mapped_column(Integer)
    number_inpatient: Mapped[Optional[int]] = mapped_column(Integer)
    A1Cresult: Mapped[Optional[str]] = mapped_column(String(20))
    insulin: Mapped[Optional[str]] = mapped_column(String(20))
    diabetesMed: Mapped[Optional[str]] = mapped_column(String(10))
    clinical_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    discharge_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    follow_up_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    follow_up_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    admission: Mapped["Admission"] = relationship(back_populates="clinical_record")


# ---------------------------------------------------------------------------
# BedAssignment / Transfer / Notification / PasswordResetToken
# ---------------------------------------------------------------------------
class BedAssignment(Base):
    __tablename__ = "bed_assignments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    encounter_id: Mapped[int] = mapped_column(ForeignKey("admissions.encounter_id"), nullable=False, index=True)
    bed_id: Mapped[int] = mapped_column(ForeignKey("beds.id"), nullable=False, index=True)
    status: Mapped[BedAssignmentStatus] = mapped_column(
        Enum(BedAssignmentStatus, name="bed_assignment_status"), default=BedAssignmentStatus.Active, nullable=False
    )
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    released_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    admission: Mapped["Admission"] = relationship(back_populates="bed_assignments")
    bed: Mapped["Bed"] = relationship()


class Transfer(Base):
    __tablename__ = "transfers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    patient_nbr: Mapped[int] = mapped_column(ForeignKey("patients.patient_nbr"), nullable=False)
    encounter_id: Mapped[Optional[int]] = mapped_column(ForeignKey("admissions.encounter_id"), nullable=True)
    source_hospital_id: Mapped[int] = mapped_column(ForeignKey("hospitals.id"), nullable=False)
    destination_hospital_id: Mapped[int] = mapped_column(ForeignKey("hospitals.id"), nullable=False)
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[TransferStatus] = mapped_column(
        Enum(TransferStatus, name="transfer_status"), default=TransferStatus.Pending, nullable=False
    )
    requested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    patient: Mapped["Patient"] = relationship()
    encounter: Mapped[Optional["Admission"]] = relationship()
    source_hospital: Mapped["Hospital"] = relationship(foreign_keys=[source_hospital_id])
    destination_hospital: Mapped["Hospital"] = relationship(foreign_keys=[destination_hospital_id])


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    notif_type: Mapped[Optional[str]] = mapped_column(String(50))
    recipient_role: Mapped[Optional[UserRole]] = mapped_column(Enum(UserRole, name="user_role"), nullable=True)
    hospital_id: Mapped[Optional[int]] = mapped_column(ForeignKey("hospitals.id"), nullable=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    related_encounter_id: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    hospital: Mapped[Optional["Hospital"]] = relationship()
    user: Mapped[Optional["User"]] = relationship()


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    token: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship()
