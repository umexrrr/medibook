from datetime import date
from typing import List
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_doctor
from app.core.exceptions import ConflictException, NotFoundException
from app.database import get_db
from app.models.availability import BlockedDate, DoctorAvailability
from app.models.doctor import Doctor
from app.schemas.availability import (
    AvailabilityBulkUpdate,
    AvailabilityRuleOut,
    BlockedDateCreate,
    BlockedDateOut,
    TimeSlotOut,
)
from app.services.slot_service import get_available_slots_for_date

router = APIRouter(prefix="/availability", tags=["Availability"])


@router.get("/doctor/{doctor_id}/rules", response_model=List[AvailabilityRuleOut])
def get_doctor_availability_rules(doctor_id: int, db: Session = Depends(get_db)):
    doctor = db.get(Doctor, doctor_id)
    if not doctor:
        raise NotFoundException("Doctor not found.")
    return (
        db.query(DoctorAvailability)
        .filter(DoctorAvailability.doctor_id == doctor_id, DoctorAvailability.is_active.is_(True))
        .order_by(DoctorAvailability.day_of_week.asc())
        .all()
    )


@router.get("/doctor/{doctor_id}/slots", response_model=List[TimeSlotOut])
def get_doctor_slots_for_date(
    doctor_id: int,
    slot_date: date = Query(..., alias="date"),
    db: Session = Depends(get_db),
):
    return get_available_slots_for_date(db, doctor_id, slot_date)


@router.get("/me", response_model=List[AvailabilityRuleOut])
def get_my_availability(
    doctor: Doctor = Depends(get_current_doctor), db: Session = Depends(get_db)
):
    return (
        db.query(DoctorAvailability)
        .filter(DoctorAvailability.doctor_id == doctor.id)
        .order_by(DoctorAvailability.day_of_week.asc())
        .all()
    )


@router.put("/me", response_model=List[AvailabilityRuleOut])
def update_my_availability(
    payload: AvailabilityBulkUpdate,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    existing_by_day = {
        rule.day_of_week: rule
        for rule in db.query(DoctorAvailability)
        .filter(DoctorAvailability.doctor_id == doctor.id)
        .all()
    }

    for item in payload.rules:
        rule = existing_by_day.get(item.day_of_week)
        if rule is None:
            rule = DoctorAvailability(
                doctor_id=doctor.id,
                day_of_week=item.day_of_week,
                start_time=item.start_time,
                end_time=item.end_time,
                slot_duration_minutes=item.slot_duration_minutes,
                break_start_time=item.break_start_time,
                break_end_time=item.break_end_time,
                is_active=item.is_active,
            )
        else:
            rule.start_time = item.start_time
            rule.end_time = item.end_time
            rule.slot_duration_minutes = item.slot_duration_minutes
            rule.break_start_time = item.break_start_time
            rule.break_end_time = item.break_end_time
            rule.is_active = item.is_active
        db.add(rule)

    db.commit()
    return (
        db.query(DoctorAvailability)
        .filter(DoctorAvailability.doctor_id == doctor.id)
        .order_by(DoctorAvailability.day_of_week.asc())
        .all()
    )


@router.get("/me/blocked-dates", response_model=List[BlockedDateOut])
def list_my_blocked_dates(
    doctor: Doctor = Depends(get_current_doctor), db: Session = Depends(get_db)
):
    return (
        db.query(BlockedDate)
        .filter(BlockedDate.doctor_id == doctor.id)
        .order_by(BlockedDate.blocked_date.asc())
        .all()
    )


@router.post("/me/blocked-dates", response_model=BlockedDateOut, status_code=status.HTTP_201_CREATED)
def add_blocked_date(
    payload: BlockedDateCreate,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    exists = (
        db.query(BlockedDate)
        .filter(
            BlockedDate.doctor_id == doctor.id,
            BlockedDate.blocked_date == payload.blocked_date,
        )
        .first()
    )
    if exists:
        raise ConflictException("This date is already blocked.")

    blocked = BlockedDate(
        doctor_id=doctor.id,
        blocked_date=payload.blocked_date,
        reason=payload.reason,
    )
    db.add(blocked)
    db.commit()
    db.refresh(blocked)
    return blocked


@router.delete("/me/blocked-dates/{blocked_id}")
def delete_blocked_date(
    blocked_id: int,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    blocked = (
        db.query(BlockedDate)
        .filter(BlockedDate.id == blocked_id, BlockedDate.doctor_id == doctor.id)
        .first()
    )
    if not blocked:
        raise NotFoundException("Blocked date not found.")
    db.delete(blocked)
    db.commit()
    return {"message": "Blocked date removed."}
