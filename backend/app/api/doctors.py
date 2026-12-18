from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_doctor
from app.core.exceptions import NotFoundException
from app.database import get_db
from app.models.appointment import Appointment
from app.models.availability import DoctorAvailability
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.review import Review
from app.models.specialization import Specialization
from app.models.user import User
from app.schemas.doctor import DoctorOut, DoctorProfileUpdate
from app.schemas.patient import PatientProfileOut

router = APIRouter(prefix="/doctors", tags=["Doctors"])


def serialize_doctor(doc: Doctor, db: Session) -> DoctorOut:
    reviews = db.query(Review).filter(Review.doctor_id == doc.id).all()
    avg_rating = round(sum(r.rating for r in reviews) / len(reviews), 1) if reviews else 0.0
    return DoctorOut(
        id=doc.id,
        user_id=doc.user_id,
        full_name=doc.user.full_name,
        email=doc.user.email,
        phone=doc.user.phone,
        specialization_id=doc.specialization_id,
        specialization_name=doc.specialization.name,
        qualifications=doc.qualifications,
        experience_years=doc.experience_years,
        consultation_fee=float(doc.consultation_fee),
        clinic_name=doc.clinic_name,
        clinic_address=doc.clinic_address,
        city=doc.city,
        bio=doc.bio,
        profile_image_url=doc.profile_image_url,
        approval_status=doc.approval_status,
        is_featured=doc.is_featured,
        is_active=doc.user.is_active,
        average_rating=avg_rating,
        review_count=len(reviews),
        created_at=doc.created_at,
    )


@router.get("", response_model=List[DoctorOut])
def list_approved_doctors(
    search: Optional[str] = Query(None, description="Search by doctor name, clinic, or city"),
    specialization_id: Optional[int] = None,
    max_fee: Optional[float] = None,
    available_day: Optional[int] = Query(None, ge=0, le=6),
    featured_only: bool = False,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Doctor)
        .join(User, Doctor.user_id == User.id)
        .filter(Doctor.approval_status == "approved", User.is_active.is_(True))
    )

    if specialization_id is not None:
        query = query.filter(Doctor.specialization_id == specialization_id)
    if max_fee is not None:
        query = query.filter(Doctor.consultation_fee <= max_fee)
    if featured_only:
        query = query.filter(Doctor.is_featured.is_(True))
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            User.full_name.ilike(term)
            | Doctor.clinic_name.ilike(term)
            | Doctor.city.ilike(term)
            | Doctor.qualifications.ilike(term)
        )
    if available_day is not None:
        query = query.join(
            DoctorAvailability, Doctor.id == DoctorAvailability.doctor_id
        ).filter(
            DoctorAvailability.day_of_week == available_day,
            DoctorAvailability.is_active.is_(True),
        )

    doctors = query.order_by(Doctor.is_featured.desc(), Doctor.id.asc()).offset(skip).limit(limit).all()
    return [serialize_doctor(d, db) for d in doctors]


@router.get("/me/profile", response_model=DoctorOut)
def get_my_doctor_profile(
    doctor: Doctor = Depends(get_current_doctor), db: Session = Depends(get_db)
):
    return serialize_doctor(doctor, db)


@router.put("/me/profile", response_model=DoctorOut)
def update_my_doctor_profile(
    payload: DoctorProfileUpdate,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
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
        doctor.qualifications = payload.qualifications.strip()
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
    if payload.profile_image_url is not None:
        doctor.profile_image_url = payload.profile_image_url

    db.add(doctor.user)
    db.add(doctor)
    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, db)


@router.get("/me/patients", response_model=List[PatientProfileOut])
def list_my_booked_patients(
    doctor: Doctor = Depends(get_current_doctor), db: Session = Depends(get_db)
):
    """Return only patients who have booked at least one appointment with this doctor."""
    patient_ids = [
        row[0]
        for row in db.query(Appointment.patient_id)
        .filter(Appointment.doctor_id == doctor.id)
        .distinct()
        .all()
    ]
    if not patient_ids:
        return []
    patients = db.query(Patient).filter(Patient.id.in_(patient_ids)).all()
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


@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor_detail(doctor_id: int, db: Session = Depends(get_db)):
    doctor = db.get(Doctor, doctor_id)
    if not doctor or doctor.approval_status != "approved" or not doctor.user.is_active:
        raise NotFoundException("Doctor not found.")
    return serialize_doctor(doctor, db)
