import json
import uuid
from datetime import date, time
from typing import Optional
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.models.appointment import Appointment
from app.models.availability import AppointmentSlot, BlockedDate, DoctorAvailability
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.prescription import Prescription
from app.models.user import User
from app.schemas.appointment import PrescriptionUpsert
from app.services.audit_service import log_audit_event
from app.services.notification_service import create_notification
from app.services.payment_service import get_payment_service
from app.services.slot_service import _generate_raw_slots
from app.utils.datetime_utils import app_now, combine_local_datetime


def _generate_appointment_code(target_date: date) -> str:
    short_id = uuid.uuid4().hex[:6].upper()
    return f"MB-{target_date.strftime('%Y%m%d')}-{short_id}"


def _validate_and_get_slot_window(
    db: Session, doctor: Doctor, target_date: date, start_time: time
) -> time:
    """Validate that (target_date, start_time) is a valid future slot for this doctor."""
    if doctor.approval_status != "approved" or not doctor.user.is_active:
        raise BadRequestException("This doctor is currently not available for booking.")

    now_local = app_now()
    slot_dt = combine_local_datetime(target_date, start_time)
    if slot_dt <= now_local:
        raise BadRequestException("Appointments can only be booked for future dates and times.")

    blocked = (
        db.query(BlockedDate)
        .filter(
            BlockedDate.doctor_id == doctor.id,
            BlockedDate.blocked_date == target_date,
        )
        .first()
    )
    if blocked:
        raise BadRequestException(
            f"Doctor is unavailable on {target_date.isoformat()}"
            + (f" ({blocked.reason})" if blocked.reason else ".")
        )

    rule = (
        db.query(DoctorAvailability)
        .filter(
            DoctorAvailability.doctor_id == doctor.id,
            DoctorAvailability.day_of_week == target_date.weekday(),
            DoctorAvailability.is_active.is_(True),
        )
        .first()
    )
    if not rule:
        raise BadRequestException("Doctor does not have working hours configured for this day.")

    valid_slots = _generate_raw_slots(rule)
    for s_time, e_time in valid_slots:
        if s_time == start_time:
            return e_time

    raise BadRequestException(
        "Selected time is outside the doctor's working hours or falls during a break."
    )


def _claim_slot(
    db: Session, doctor_id: int, target_date: date, start_time: time, end_time: time
) -> AppointmentSlot:
    """Claim an AppointmentSlot atomically, preventing double-booking."""
    query = db.query(AppointmentSlot).filter(
        AppointmentSlot.doctor_id == doctor_id,
        AppointmentSlot.slot_date == target_date,
        AppointmentSlot.start_time == start_time,
    )
    if not settings.is_sqlite:
        query = query.with_for_update()

    slot = query.first()

    # Also verify no active appointment already holds this date+time
    existing_appt = (
        db.query(Appointment)
        .filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == target_date,
            Appointment.start_time == start_time,
            Appointment.status.in_(["Pending", "Confirmed"]),
        )
        .first()
    )
    if existing_appt or (slot and slot.is_booked):
        raise ConflictException("This time slot is already booked. Please choose another slot.")

    if slot is None:
        slot = AppointmentSlot(
            doctor_id=doctor_id,
            slot_date=target_date,
            start_time=start_time,
            end_time=end_time,
            is_booked=True,
        )
        db.add(slot)
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise ConflictException("This time slot was just booked by another patient.")
    else:
        slot.is_booked = True
        slot.end_time = end_time
        db.add(slot)
        db.flush()

    return slot


def book_appointment(
    db: Session,
    *,
    patient: Patient,
    doctor_id: int,
    appointment_date: date,
    start_time: time,
    reason_for_visit: Optional[str] = None,
) -> Appointment:
    doctor = db.get(Doctor, doctor_id)
    if not doctor:
        raise NotFoundException("Doctor not found.")

    end_time = _validate_and_get_slot_window(db, doctor, appointment_date, start_time)
    slot = _claim_slot(db, doctor.id, appointment_date, start_time, end_time)

    appointment = Appointment(
        appointment_code=_generate_appointment_code(appointment_date),
        patient_id=patient.id,
        doctor_id=doctor.id,
        slot_id=slot.id,
        appointment_date=appointment_date,
        start_time=start_time,
        end_time=end_time,
        status="Pending",
        reason_for_visit=reason_for_visit,
    )
    db.add(appointment)
    db.flush()

    payment_service = get_payment_service()
    payment_service.create_pending_payment(
        db, appointment=appointment, amount=float(doctor.consultation_fee)
    )

    create_notification(
        db,
        user_id=patient.user_id,
        title="Appointment Booked",
        message=(
            f"Your appointment ({appointment.appointment_code}) with Dr. {doctor.user.full_name} "
            f"on {appointment_date.isoformat()} at {start_time.strftime('%H:%M')} is Pending confirmation."
        ),
        notif_type="appointment_booked",
        related_appointment_id=appointment.id,
    )
    create_notification(
        db,
        user_id=doctor.user_id,
        title="New Appointment Request",
        message=(
            f"New appointment request ({appointment.appointment_code}) from {patient.user.full_name} "
            f"for {appointment_date.isoformat()} at {start_time.strftime('%H:%M')}."
        ),
        notif_type="appointment_request",
        related_appointment_id=appointment.id,
    )

    log_audit_event(
        db,
        actor_user_id=patient.user_id,
        action="APPOINTMENT_BOOKED",
        target_type="appointment",
        target_id=appointment.id,
        details=f"Booked {appointment.appointment_code} with doctor_id={doctor.id}",
    )

    db.commit()
    db.refresh(appointment)
    return appointment


def cancel_appointment(
    db: Session,
    *,
    appointment: Appointment,
    actor_user: User,
    cancellation_reason: Optional[str] = None,
) -> Appointment:
    if appointment.status in ("Completed", "Cancelled", "Rejected"):
        raise BadRequestException(
            f"Cannot cancel an appointment with status '{appointment.status}'."
        )

    if actor_user.role == "patient":
        if not actor_user.patient_profile or appointment.patient_id != actor_user.patient_profile.id:
            raise ForbiddenException("You can only cancel your own appointments.")
    elif actor_user.role == "doctor":
        if not actor_user.doctor_profile or appointment.doctor_id != actor_user.doctor_profile.id:
            raise ForbiddenException("You can only cancel your own appointments.")
    elif actor_user.role != "admin":
        raise ForbiddenException()

    appointment.status = "Cancelled"
    appointment.cancelled_by = actor_user.role
    appointment.cancellation_reason = cancellation_reason
    db.add(appointment)

    if appointment.slot_id:
        slot = db.get(AppointmentSlot, appointment.slot_id)
        if slot:
            slot.is_booked = False
            db.add(slot)

    create_notification(
        db,
        user_id=appointment.patient.user_id,
        title="Appointment Cancelled",
        message=(
            f"Appointment {appointment.appointment_code} on {appointment.appointment_date.isoformat()} "
            f"at {appointment.start_time.strftime('%H:%M')} has been cancelled."
        ),
        notif_type="appointment_cancelled",
        related_appointment_id=appointment.id,
    )
    create_notification(
        db,
        user_id=appointment.doctor.user_id,
        title="Appointment Cancelled",
        message=(
            f"Appointment {appointment.appointment_code} with {appointment.patient.user.full_name} "
            f"on {appointment.appointment_date.isoformat()} at {appointment.start_time.strftime('%H:%M')} was cancelled."
        ),
        notif_type="appointment_cancelled",
        related_appointment_id=appointment.id,
    )

    log_audit_event(
        db,
        actor_user_id=actor_user.id,
        action="APPOINTMENT_CANCELLED",
        target_type="appointment",
        target_id=appointment.id,
        details=f"Cancelled by {actor_user.role}: {cancellation_reason or 'No reason provided'}",
    )

    db.commit()
    db.refresh(appointment)
    return appointment


def reschedule_appointment(
    db: Session,
    *,
    appointment: Appointment,
    actor_user: User,
    new_date: date,
    new_start_time: time,
    reason: Optional[str] = None,
) -> Appointment:
    if actor_user.role == "patient":
        if not actor_user.patient_profile or appointment.patient_id != actor_user.patient_profile.id:
            raise ForbiddenException("You can only reschedule your own appointments.")
    elif actor_user.role != "admin":
        raise ForbiddenException("Only the patient or an administrator can reschedule.")

    if appointment.status not in ("Pending", "Confirmed"):
        raise BadRequestException(
            f"Cannot reschedule an appointment with status '{appointment.status}'."
        )

    if appointment.appointment_date == new_date and appointment.start_time == new_start_time:
        raise BadRequestException("New date and time must differ from the current slot.")

    doctor = appointment.doctor
    new_end_time = _validate_and_get_slot_window(db, doctor, new_date, new_start_time)

    # Release old slot first only after new slot is validated; claim new slot
    new_slot = _claim_slot(db, doctor.id, new_date, new_start_time, new_end_time)

    if appointment.slot_id:
        old_slot = db.get(AppointmentSlot, appointment.slot_id)
        if old_slot:
            old_slot.is_booked = False
            db.add(old_slot)

    appointment.appointment_date = new_date
    appointment.start_time = new_start_time
    appointment.end_time = new_end_time
    appointment.slot_id = new_slot.id
    appointment.status = "Pending"
    if reason:
        appointment.reason_for_visit = (
            f"{appointment.reason_for_visit}\n[Rescheduled]: {reason}"
            if appointment.reason_for_visit
            else f"[Rescheduled]: {reason}"
        )
    db.add(appointment)

    create_notification(
        db,
        user_id=appointment.patient.user_id,
        title="Appointment Rescheduled",
        message=(
            f"Appointment {appointment.appointment_code} has been rescheduled to "
            f"{new_date.isoformat()} at {new_start_time.strftime('%H:%M')} (Pending confirmation)."
        ),
        notif_type="appointment_rescheduled",
        related_appointment_id=appointment.id,
    )
    create_notification(
        db,
        user_id=appointment.doctor.user_id,
        title="Appointment Rescheduled",
        message=(
            f"Patient {appointment.patient.user.full_name} rescheduled {appointment.appointment_code} "
            f"to {new_date.isoformat()} at {new_start_time.strftime('%H:%M')}."
        ),
        notif_type="appointment_rescheduled",
        related_appointment_id=appointment.id,
    )

    log_audit_event(
        db,
        actor_user_id=actor_user.id,
        action="APPOINTMENT_RESCHEDULED",
        target_type="appointment",
        target_id=appointment.id,
        details=f"Rescheduled to {new_date.isoformat()} {new_start_time.strftime('%H:%M')}",
    )

    db.commit()
    db.refresh(appointment)
    return appointment


def doctor_transition_appointment(
    db: Session,
    *,
    appointment: Appointment,
    doctor: Doctor,
    action: str,
    reason: Optional[str] = None,
) -> Appointment:
    if appointment.doctor_id != doctor.id:
        raise ForbiddenException("You do not have access to this appointment.")

    if action == "confirm":
        if appointment.status != "Pending":
            raise BadRequestException("Only Pending appointments can be confirmed.")
        appointment.status = "Confirmed"
        notif_title = "Appointment Confirmed"
        notif_msg = (
            f"Dr. {doctor.user.full_name} confirmed your appointment {appointment.appointment_code} "
            f"on {appointment.appointment_date.isoformat()} at {appointment.start_time.strftime('%H:%M')}."
        )
        notif_type = "appointment_confirmed"
    elif action == "reject":
        if appointment.status != "Pending":
            raise BadRequestException("Only Pending appointments can be rejected.")
        appointment.status = "Rejected"
        appointment.cancellation_reason = reason
        appointment.cancelled_by = "doctor"
        if appointment.slot_id:
            slot = db.get(AppointmentSlot, appointment.slot_id)
            if slot:
                slot.is_booked = False
                db.add(slot)
        notif_title = "Appointment Rejected"
        notif_msg = (
            f"Dr. {doctor.user.full_name} could not accept appointment {appointment.appointment_code}"
            + (f": {reason}" if reason else ".")
        )
        notif_type = "appointment_rejected"
    elif action == "complete":
        if appointment.status not in ("Confirmed", "Pending"):
            raise BadRequestException("Only Confirmed or Pending appointments can be marked completed.")
        appointment.status = "Completed"
        notif_title = "Consultation Completed"
        notif_msg = (
            f"Your consultation {appointment.appointment_code} with Dr. {doctor.user.full_name} "
            "has been marked as Completed."
        )
        notif_type = "appointment_completed"
    else:
        raise BadRequestException("Invalid transition action.")

    db.add(appointment)
    create_notification(
        db,
        user_id=appointment.patient.user_id,
        title=notif_title,
        message=notif_msg,
        notif_type=notif_type,
        related_appointment_id=appointment.id,
    )
    log_audit_event(
        db,
        actor_user_id=doctor.user_id,
        action=f"APPOINTMENT_{action.upper()}",
        target_type="appointment",
        target_id=appointment.id,
    )
    db.commit()
    db.refresh(appointment)
    return appointment


def upsert_prescription(
    db: Session,
    *,
    appointment: Appointment,
    doctor: Doctor,
    payload: PrescriptionUpsert,
) -> Prescription:
    if appointment.doctor_id != doctor.id:
        raise ForbiddenException("You do not have access to this appointment.")

    rx = (
        db.query(Prescription)
        .filter(Prescription.appointment_id == appointment.id)
        .first()
    )
    meds_json = json.dumps([m.model_dump() for m in payload.medications])
    if rx is None:
        rx = Prescription(
            appointment_id=appointment.id,
            doctor_id=doctor.id,
            patient_id=appointment.patient_id,
            diagnosis=payload.diagnosis,
            medications_json=meds_json,
            instructions=payload.instructions,
            follow_up_date=payload.follow_up_date,
        )
    else:
        rx.diagnosis = payload.diagnosis
        rx.medications_json = meds_json
        rx.instructions = payload.instructions
        rx.follow_up_date = payload.follow_up_date

    db.add(rx)
    create_notification(
        db,
        user_id=appointment.patient.user_id,
        title="Prescription Updated",
        message=f"Dr. {doctor.user.full_name} added/updated your prescription for {appointment.appointment_code}.",
        notif_type="prescription",
        related_appointment_id=appointment.id,
    )
    db.commit()
    db.refresh(rx)
    return rx
