"""Pydantic v2 schemas (Create/Update/Read variants) mirroring the ORM models."""
from datetime import date, datetime
from typing import Optional, List

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.models import (
    UserRole,
    BedStatus,
    AdmissionStatus,
    BedAssignmentStatus,
    TransferStatus,
)


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=6)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserRead"


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------
class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: UserRole
    hospital_id: Optional[int] = None
    is_active: bool = True


class UserCreate(UserBase):
    password: str = Field(min_length=6)


class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[UserRole] = None
    hospital_id: Optional[int] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=6)


class UserSelfUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = Field(default=None, min_length=6)


class UserRead(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------------------------------------------------------------------------
# Hospital / Department / Ward / Bed
# ---------------------------------------------------------------------------
class HospitalBase(BaseModel):
    name: str
    region: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None


class HospitalCreate(HospitalBase):
    pass


class HospitalUpdate(BaseModel):
    name: Optional[str] = None
    region: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None


class HospitalRead(HospitalBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


class DepartmentBase(BaseModel):
    hospital_id: int
    name: str


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    hospital_id: Optional[int] = None


class DepartmentRead(DepartmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


class WardBase(BaseModel):
    department_id: int
    hospital_id: int
    name: str
    capacity: int


class WardCreate(WardBase):
    pass


class WardUpdate(BaseModel):
    name: Optional[str] = None
    capacity: Optional[int] = None
    department_id: Optional[int] = None


class WardRead(WardBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


class BedBase(BaseModel):
    ward_id: int
    hospital_id: int
    bed_number: str
    status: BedStatus = BedStatus.Available


class BedCreate(BedBase):
    pass


class BedUpdate(BaseModel):
    bed_number: Optional[str] = None
    status: Optional[BedStatus] = None
    ward_id: Optional[int] = None


class BedRead(BedBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    ward: Optional[str] = None
    hospital: Optional[str] = None


# ---------------------------------------------------------------------------
# Patient / Admission / ClinicalRecord
# ---------------------------------------------------------------------------
class ClinicalNotesUpdate(BaseModel):
    notes: str


class DischargeUpdate(BaseModel):
    discharge_summary: str
    follow_up_date: Optional[date] = None


class FollowUpUpdate(BaseModel):
    follow_up_date: Optional[date] = None
    follow_up_completed: Optional[bool] = None


class AdmissionStatusUpdate(BaseModel):
    status: AdmissionStatus


class PatientCreate(BaseModel):
    race: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[str] = None
    hospital_id: int


class AdmissionCreate(BaseModel):
    # Either reference an existing patient...
    patient_nbr: Optional[int] = None
    # ...or supply demographics to register a new one inline.
    race: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[str] = None
    hospital_id: int
    admission_type_id: Optional[int] = None
    admission_source_id: Optional[int] = None
    reason: Optional[str] = None


class AdmissionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    encounter_id: int
    patient_nbr: int
    hospital_id: Optional[int] = None
    hospital: Optional[str] = None
    ward_id: Optional[int] = None
    ward: Optional[str] = None
    bed_number: Optional[str] = None
    admission_type_id: Optional[int] = None
    discharge_disposition_id: Optional[int] = None
    admission_source_id: Optional[int] = None
    time_in_hospital: Optional[int] = None
    readmitted: Optional[str] = None
    admission_date: Optional[datetime] = None
    discharge_date: Optional[datetime] = None
    status: AdmissionStatus
    created_at: datetime
    diag_1: Optional[str] = None
    diag_2: Optional[str] = None
    diag_3: Optional[str] = None
    num_lab_procedures: Optional[int] = None
    num_medications: Optional[int] = None
    number_outpatient: Optional[int] = None
    number_emergency: Optional[int] = None
    number_inpatient: Optional[int] = None
    A1Cresult: Optional[str] = None
    insulin: Optional[str] = None
    diabetesMed: Optional[str] = None
    clinical_notes: Optional[str] = None
    discharge_summary: Optional[str] = None
    follow_up_date: Optional[date] = None
    follow_up_completed: bool = False


class AdmissionDetailRead(AdmissionRead):
    pass


class PatientRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_nbr: int
    race: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[str] = None
    hospital_id: Optional[int] = None
    hospital: Optional[str] = None
    ward_id: Optional[int] = None
    ward: Optional[str] = None
    created_at: datetime
    high_readmission_risk: bool = False


class PatientDetailRead(PatientRead):
    admissions: List[AdmissionDetailRead] = []


# ---------------------------------------------------------------------------
# BedAssignment
# ---------------------------------------------------------------------------
class BedAssignmentCreate(BaseModel):
    encounter_id: int
    bed_id: int


class BedAssignmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    encounter_id: int
    bed_id: int
    status: BedAssignmentStatus
    assigned_at: datetime
    released_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Transfer
# ---------------------------------------------------------------------------
class TransferCreate(BaseModel):
    patient_nbr: int
    encounter_id: Optional[int] = None
    source_hospital_id: int
    destination_hospital_id: int
    reason: Optional[str] = None


class TransferStatusUpdate(BaseModel):
    status: TransferStatus


class TransferRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    patient_nbr: int
    encounter_id: Optional[int] = None
    source_hospital_id: int
    source_hospital: Optional[str] = None
    destination_hospital_id: int
    destination_hospital: Optional[str] = None
    reason: Optional[str] = None
    status: TransferStatus
    requested_at: datetime
    updated_at: datetime


# ---------------------------------------------------------------------------
# Notification
# ---------------------------------------------------------------------------
class NotificationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    message: str
    notif_type: Optional[str] = None
    recipient_role: Optional[UserRole] = None
    hospital_id: Optional[int] = None
    user_id: Optional[int] = None
    related_encounter_id: Optional[int] = None
    is_read: bool
    created_at: datetime


# ---------------------------------------------------------------------------
# Pagination wrapper
# ---------------------------------------------------------------------------
class Page(BaseModel):
    items: list
    total: int
    page: int
    page_size: int


TokenResponse.model_rebuild()
