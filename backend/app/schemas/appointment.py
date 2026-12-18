from datetime import date, datetime, time
from typing import List, Optional
from pydantic import BaseModel, Field


class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: date
    start_time: time
    reason_for_visit: Optional[str] = Field(None, max_length=1000)


class AppointmentReschedule(BaseModel):
    appointment_date: date
    start_time: time
    reason: Optional[str] = Field(None, max_length=500)


class AppointmentCancel(BaseModel):
    cancellation_reason: Optional[str] = Field(None, max_length=500)


class AppointmentDoctorNotesUpdate(BaseModel):
    consultation_notes: str = Field(..., min_length=1, max_length=5000)


class MedicationItem(BaseModel):
    name: str
    dosage: str
    frequency: str
    duration: str


class PrescriptionUpsert(BaseModel):
    diagnosis: str = Field(..., min_length=2, max_length=2000)
    medications: List[MedicationItem] = Field(default_factory=list)
    instructions: Optional[str] = Field(None, max_length=2000)
    follow_up_date: Optional[date] = None


class PrescriptionOut(BaseModel):
    id: int
    appointment_id: int
    diagnosis: str
    medications: List[MedicationItem]
    instructions: Optional[str] = None
    follow_up_date: Optional[date] = None
    created_at: datetime


class AppointmentOut(BaseModel):
    id: int
    appointment_code: str
    patient_id: int
    patient_name: str
    patient_email: str
    patient_phone: Optional[str] = None
    doctor_id: int
    doctor_name: str
    doctor_specialization: str
    doctor_clinic_name: Optional[str] = None
    consultation_fee: float
    appointment_date: date
    start_time: time
    end_time: time
    status: str
    reason_for_visit: Optional[str] = None
    consultation_notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    cancelled_by: Optional[str] = None
    payment_status: Optional[str] = None
    payment_ref: Optional[str] = None
    has_prescription: bool = False
    has_review: bool = False
    created_at: datetime
    updated_at: datetime
