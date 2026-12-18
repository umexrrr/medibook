import json
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_doctor, get_current_patient, get_current_user
from app.core.exceptions import ForbiddenException, NotFoundException
from app.database import get_db
from app.models.appointment import Appointment
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.payment import Payment
from app.models.prescription import Prescription
from app.models.user import User
from app.schemas.appointment import (
    AppointmentCancel,
    AppointmentCreate,
    AppointmentDoctorNotesUpdate,
    AppointmentOut,
    AppointmentReschedule,
    MedicationItem,
    PrescriptionOut,
    PrescriptionUpsert,
)
from app.services.booking_service import (
    book_appointment,
    cancel_appointment,
    doctor_transition_appointment,
    reschedule_appointment,
    upsert_prescription,
)

router = APIRouter(prefix="/appointments", tags=["Appointments"])


def serialize_appointment(appt: Appointment, db: Session) -> AppointmentOut:
    payment = (
        db.query(Payment)
        .filter(Payment.appointment_id == appt.id)
        .order_by(Payment.id.desc())
        .first()
    )
    return AppointmentOut(
        id=appt.id,
        appointment_code=appt.appointment_code,
        patient_id=appt.patient_id,
        patient_name=appt.patient.user.full_name,
        patient_email=appt.patient.user.email,
        patient_phone=appt.patient.user.phone,
        doctor_id=appt.doctor_id,
        doctor_name=appt.doctor.user.full_name,
        doctor_specialization=appt.doctor.specialization.name,
        doctor_clinic_name=appt.doctor.clinic_name,
        consultation_fee=float(appt.doctor.consultation_fee),
        appointment_date=appt.appointment_date,
        start_time=appt.start_time,
        end_time=appt.end_time,
        status=appt.status,
        reason_for_visit=appt.reason_for_visit,
        consultation_notes=appt.consultation_notes,
        cancellation_reason=appt.cancellation_reason,
        cancelled_by=appt.cancelled_by,
        payment_status=payment.status if payment else None,
        payment_ref=payment.transaction_ref if payment else None,
        has_prescription=appt.prescription is not None,
        has_review=appt.review is not None,
        created_at=appt.created_at,
        updated_at=appt.updated_at,
    )


def _check_appointment_access(appt: Appointment, current_user: User) -> None:
    if current_user.role == "admin":
        return
    if current_user.role == "patient":
        if current_user.patient_profile and appt.patient_id == current_user.patient_profile.id:
            return
    if current_user.role == "doctor":
        if current_user.doctor_profile and appt.doctor_id == current_user.doctor_profile.id:
            return
    raise ForbiddenException("You do not have access to this appointment.")


@router.post("", response_model=AppointmentOut, status_code=status.HTTP_201_CREATED)
def create_appointment(
    payload: AppointmentCreate,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    appt = book_appointment(
        db,
        patient=patient,
        doctor_id=payload.doctor_id,
        appointment_date=payload.appointment_date,
        start_time=payload.start_time,
        reason_for_visit=payload.reason_for_visit,
    )
    return serialize_appointment(appt, db)


@router.get("/my", response_model=List[AppointmentOut])
def list_my_appointments(
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Appointment)
    if current_user.role == "patient" and current_user.patient_profile:
        query = query.filter(Appointment.patient_id == current_user.patient_profile.id)
    elif current_user.role == "doctor" and current_user.doctor_profile:
        query = query.filter(Appointment.doctor_id == current_user.doctor_profile.id)
    elif current_user.role == "admin":
        pass
    else:
        raise ForbiddenException("Invalid profile.")

    if status_filter:
        query = query.filter(Appointment.status == status_filter)

    appts = query.order_by(
        Appointment.appointment_date.desc(), Appointment.start_time.desc()
    ).all()
    return [serialize_appointment(a, db) for a in appts]


@router.get("/{appointment_id}", response_model=AppointmentOut)
def get_appointment(
    appointment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    _check_appointment_access(appt, current_user)
    return serialize_appointment(appt, db)


@router.post("/{appointment_id}/cancel", response_model=AppointmentOut)
def cancel_my_appointment(
    appointment_id: int,
    payload: AppointmentCancel = AppointmentCancel(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    updated = cancel_appointment(
        db,
        appointment=appt,
        actor_user=current_user,
        cancellation_reason=payload.cancellation_reason,
    )
    return serialize_appointment(updated, db)


@router.post("/{appointment_id}/reschedule", response_model=AppointmentOut)
def reschedule_my_appointment(
    appointment_id: int,
    payload: AppointmentReschedule,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    updated = reschedule_appointment(
        db,
        appointment=appt,
        actor_user=current_user,
        new_date=payload.appointment_date,
        new_start_time=payload.start_time,
        reason=payload.reason,
    )
    return serialize_appointment(updated, db)


@router.post("/{appointment_id}/confirm", response_model=AppointmentOut)
def confirm_appointment(
    appointment_id: int,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    updated = doctor_transition_appointment(
        db, appointment=appt, doctor=doctor, action="confirm"
    )
    return serialize_appointment(updated, db)


@router.post("/{appointment_id}/reject", response_model=AppointmentOut)
def reject_appointment(
    appointment_id: int,
    payload: AppointmentCancel = AppointmentCancel(),
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    updated = doctor_transition_appointment(
        db,
        appointment=appt,
        doctor=doctor,
        action="reject",
        reason=payload.cancellation_reason,
    )
    return serialize_appointment(updated, db)


@router.post("/{appointment_id}/complete", response_model=AppointmentOut)
def complete_appointment(
    appointment_id: int,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    updated = doctor_transition_appointment(
        db, appointment=appt, doctor=doctor, action="complete"
    )
    return serialize_appointment(updated, db)


@router.put("/{appointment_id}/notes", response_model=AppointmentOut)
def update_consultation_notes(
    appointment_id: int,
    payload: AppointmentDoctorNotesUpdate,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    if appt.doctor_id != doctor.id:
        raise ForbiddenException("You do not have access to this appointment.")
    appt.consultation_notes = payload.consultation_notes
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return serialize_appointment(appt, db)


@router.put("/{appointment_id}/prescription", response_model=PrescriptionOut)
def save_prescription(
    appointment_id: int,
    payload: PrescriptionUpsert,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    rx = upsert_prescription(db, appointment=appt, doctor=doctor, payload=payload)
    meds = [MedicationItem(**m) for m in json.loads(rx.medications_json or "[]")]
    return PrescriptionOut(
        id=rx.id,
        appointment_id=rx.appointment_id,
        diagnosis=rx.diagnosis,
        medications=meds,
        instructions=rx.instructions,
        follow_up_date=rx.follow_up_date,
        created_at=rx.created_at,
    )


@router.get("/{appointment_id}/prescription", response_model=PrescriptionOut)
def get_prescription(
    appointment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    _check_appointment_access(appt, current_user)
    rx = db.query(Prescription).filter(Prescription.appointment_id == appt.id).first()
    if not rx:
        raise NotFoundException("No prescription found for this appointment.")
    meds = [MedicationItem(**m) for m in json.loads(rx.medications_json or "[]")]
    return PrescriptionOut(
        id=rx.id,
        appointment_id=rx.appointment_id,
        diagnosis=rx.diagnosis,
        medications=meds,
        instructions=rx.instructions,
        follow_up_date=rx.follow_up_date,
        created_at=rx.created_at,
    )
