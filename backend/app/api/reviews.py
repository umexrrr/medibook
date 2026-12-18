from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_patient
from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.database import get_db
from app.models.appointment import Appointment
from app.models.patient import Patient
from app.models.review import Review
from app.schemas.review import ReviewCreate, ReviewOut

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.get("/doctor/{doctor_id}", response_model=List[ReviewOut])
def list_doctor_reviews(doctor_id: int, db: Session = Depends(get_db)):
    reviews = (
        db.query(Review)
        .filter(Review.doctor_id == doctor_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return [
        ReviewOut(
            id=r.id,
            appointment_id=r.appointment_id,
            patient_id=r.patient_id,
            patient_name=r.patient.user.full_name,
            doctor_id=r.doctor_id,
            rating=r.rating,
            comment=r.comment,
            is_demo=r.is_demo,
            created_at=r.created_at,
        )
        for r in reviews
    ]


@router.post("", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_review(
    payload: ReviewCreate,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, payload.appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    if appt.patient_id != patient.id:
        raise ForbiddenException("You can only review your own appointments.")
    if appt.status != "Completed":
        raise BadRequestException("You can only review completed appointments.")

    existing = db.query(Review).filter(Review.appointment_id == appt.id).first()
    if existing:
        raise ConflictException("You have already reviewed this appointment.")

    review = Review(
        appointment_id=appt.id,
        patient_id=patient.id,
        doctor_id=appt.doctor_id,
        rating=payload.rating,
        comment=payload.comment,
        is_demo=False,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return ReviewOut(
        id=review.id,
        appointment_id=review.appointment_id,
        patient_id=review.patient_id,
        patient_name=patient.user.full_name,
        doctor_id=review.doctor_id,
        rating=review.rating,
        comment=review.comment,
        is_demo=review.is_demo,
        created_at=review.created_at,
    )
