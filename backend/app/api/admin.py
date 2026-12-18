from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.appointments import serialize_appointment
from app.api.deps import get_current_admin
from app.api.doctors import serialize_doctor
from app.core.exceptions import BadRequestException, NotFoundException
from app.database import get_db
from app.models.appointment import Appointment
from app.models.audit_log import AuditLog
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.specialization import Specialization
from app.models.user import User
from app.schemas.admin import AuditLogOut
from app.schemas.appointment import AppointmentOut
from app.schemas.doctor import DoctorAdminUpdate, DoctorOut
from app.schemas.patient import PatientProfileOut
from app.services.audit_service import log_audit_event
from app.services.notification_service import create_notification

router = APIRouter(prefix="/admin", tags=["Administration"])


@router.get("/doctors", response_model=List[DoctorOut])
def admin_list_doctors(
    approval_status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    query = db.query(Doctor).join(User, Doctor.user_id == User.id)
    if approval_status:
        query = query.filter(Doctor.approval_status == approval_status)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(User.full_name.ilike(term) | User.email.ilike(term))
    doctors = query.order_by(Doctor.created_at.desc()).all()
    return [serialize_doctor(d, db) for d in doctors]


@router.post("/doctors/{doctor_id}/approve", response_model=DoctorOut)
def approve_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    doctor = db.get(Doctor, doctor_id)
    if not doctor:
        raise NotFoundException("Doctor not found.")
    doctor.approval_status = "approved"
    doctor.user.is_active = True
    db.add(doctor)
    db.add(doctor.user)

    create_notification(
        db,
        user_id=doctor.user_id,
        title="Profile Approved",
        message="Congratulations! Your doctor profile has been approved and is now publicly bookable on MediBook.",
        notif_type="account_approved",
    )
    log_audit_event(
        db,
        actor_user_id=admin_user.id,
        action="DOCTOR_APPROVED",
        target_type="doctor",
        target_id=doctor.id,
    )
    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, db)


@router.post("/doctors/{doctor_id}/reject", response_model=DoctorOut)
def reject_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    doctor = db.get(Doctor, doctor_id)
    if not doctor:
        raise NotFoundException("Doctor not found.")
    doctor.approval_status = "rejected"
    db.add(doctor)

    create_notification(
        db,
        user_id=doctor.user_id,
        title="Profile Not Approved",
        message="Your doctor registration was not approved by the administrator. Please contact support for details.",
        notif_type="account_rejected",
    )
    log_audit_event(
        db,
        actor_user_id=admin_user.id,
        action="DOCTOR_REJECTED",
        target_type="doctor",
        target_id=doctor.id,
    )
    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, db)


@router.put("/doctors/{doctor_id}", response_model=DoctorOut)
def admin_update_doctor(
    doctor_id: int,
    payload: DoctorAdminUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    doctor = db.get(Doctor, doctor_id)
    if not doctor:
        raise NotFoundException("Doctor not found.")

    if payload.full_name is not None:
        doctor.user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        doctor.user.phone = payload.phone
    if payload.specialization_id is not None:
        spec = db.get(Specialization, payload.specialization_id)
        if not spec:
            raise NotFoundException("Specialization not found.")
        doctor.specialization_id = spec.id
    if payload.qualifications is not None:
        doctor.qualifications = payload.qualifications
    if payload.experience_years is not None:
        doctor.experience_years = payload.experience_years
    if payload.consultation_fee is not None:
        doctor.consultation_fee = payload.consultation_fee
    if payload.clinic_name is not None:
        doctor.clinic_name = payload.clinic_name
    if payload.clinic_address is not None:
        doctor.clinic_address = payload.clinic_address
    if payload.city is not None:
        doctor.city = payload.city
    if payload.bio is not None:
        doctor.bio = payload.bio
    if payload.approval_status is not None:
        doctor.approval_status = payload.approval_status
    if payload.is_featured is not None:
        doctor.is_featured = payload.is_featured
    if payload.is_active is not None:
        doctor.user.is_active = payload.is_active

    db.add(doctor.user)
    db.add(doctor)
    log_audit_event(
        db,
        actor_user_id=admin_user.id,
        action="DOCTOR_UPDATED_BY_ADMIN",
        target_type="doctor",
        target_id=doctor.id,
    )
    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, db)


@router.get("/patients", response_model=List[PatientProfileOut])
def admin_list_patients(
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    query = db.query(Patient).join(User, Patient.user_id == User.id)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(User.full_name.ilike(term) | User.email.ilike(term))
    patients = query.order_by(Patient.created_at.desc()).all()
    return [
        PatientProfileOut(
            id=p.id,
            user_id=p.user_id,
            full_name=p.user.full_name,
            email=p.user.email,
            phone=p.user.phone,
            date_of_birth=p.date_of_birth,
            gender=p.gender,
            blood_group=p.blood_group,
            address=p.address,
            emergency_contact=p.emergency_contact,
            medical_history_summary=p.medical_history_summary,
            created_at=p.created_at,
        )
        for p in patients
    ]


@router.post("/users/{user_id}/toggle-active")
def admin_toggle_user_active(
    user_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    user = db.get(User, user_id)
    if not user:
        raise NotFoundException("User not found.")
    if user.id == admin_user.id:
        raise BadRequestException("You cannot deactivate your own admin account.")

    user.is_active = not user.is_active
    db.add(user)
    log_audit_event(
        db,
        actor_user_id=admin_user.id,
        action="USER_ACTIVE_TOGGLED",
        target_type="user",
        target_id=user.id,
        details=f"is_active={user.is_active}",
    )
    db.commit()
    return {"user_id": user.id, "is_active": user.is_active}


@router.get("/appointments", response_model=List[AppointmentOut])
def admin_list_appointments(
    status: Optional[str] = None,
    doctor_id: Optional[int] = None,
    appointment_date: Optional[date] = None,
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    query = db.query(Appointment)
    if status:
        query = query.filter(Appointment.status == status)
    if doctor_id:
        query = query.filter(Appointment.doctor_id == doctor_id)
    if appointment_date:
        query = query.filter(Appointment.appointment_date == appointment_date)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(Appointment.appointment_code.ilike(term))

    appts = (
        query.order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [serialize_appointment(a, db) for a in appts]


@router.get("/audit-logs", response_model=List[AuditLogOut])
def admin_list_audit_logs(
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        AuditLogOut(
            id=log.id,
            actor_user_id=log.actor_user_id,
            actor_name=log.actor_user.full_name if log.actor_user else "System",
            action=log.action,
            target_type=log.target_type,
            target_id=log.target_id,
            details=log.details,
            ip_address=log.ip_address,
            created_at=log.created_at,
        )
        for log in logs
    ]
