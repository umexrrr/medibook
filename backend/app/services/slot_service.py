from datetime import date, datetime, time, timedelta
from typing import List, Tuple
from sqlalchemy.orm import Session

from app.models.appointment import Appointment
from app.models.availability import BlockedDate, DoctorAvailability
from app.models.doctor import Doctor
from app.schemas.availability import TimeSlotOut
from app.utils.datetime_utils import app_now, combine_local_datetime


def _generate_raw_slots(rule: DoctorAvailability) -> List[Tuple[time, time]]:
    """Generate (start_time, end_time) tuples from an availability rule, excluding breaks."""
    slots: List[Tuple[time, time]] = []
    base_date = date(2000, 1, 1)
    cursor = datetime.combine(base_date, rule.start_time)
    end_dt = datetime.combine(base_date, rule.end_time)
    delta = timedelta(minutes=rule.slot_duration_minutes)

    break_start_dt = (
        datetime.combine(base_date, rule.break_start_time)
        if rule.break_start_time
        else None
    )
    break_end_dt = (
        datetime.combine(base_date, rule.break_end_time)
        if rule.break_end_time
        else None
    )

    while cursor + delta <= end_dt:
        slot_start_dt = cursor
        slot_end_dt = cursor + delta

        overlaps_break = False
        if break_start_dt and break_end_dt:
            if slot_start_dt < break_end_dt and slot_end_dt > break_start_dt:
                overlaps_break = True

        if not overlaps_break:
            slots.append((slot_start_dt.time(), slot_end_dt.time()))
        cursor = slot_end_dt

    return slots


def get_available_slots_for_date(
    db: Session, doctor_id: int, target_date: date
) -> List[TimeSlotOut]:
    """Return all schedule slots for a doctor on a given date with availability flags."""
    doctor = db.get(Doctor, doctor_id)
    if not doctor or doctor.approval_status != "approved" or not doctor.user.is_active:
        return []

    now_local = app_now()
    if target_date < now_local.date():
        return []

    is_blocked = (
        db.query(BlockedDate)
        .filter(
            BlockedDate.doctor_id == doctor_id,
            BlockedDate.blocked_date == target_date,
        )
        .first()
    )
    if is_blocked:
        return []

    rule = (
        db.query(DoctorAvailability)
        .filter(
            DoctorAvailability.doctor_id == doctor_id,
            DoctorAvailability.day_of_week == target_date.weekday(),
            DoctorAvailability.is_active.is_(True),
        )
        .first()
    )
    if not rule:
        return []

    raw_slots = _generate_raw_slots(rule)

    booked_starts = {
        appt.start_time
        for appt in db.query(Appointment)
        .filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == target_date,
            Appointment.status.in_(["Pending", "Confirmed"]),
        )
        .all()
    }

    result: List[TimeSlotOut] = []
    for s_time, e_time in raw_slots:
        slot_dt = combine_local_datetime(target_date, s_time)
        is_future = slot_dt > now_local
        is_available = is_future and (s_time not in booked_starts)
        result.append(
            TimeSlotOut(
                start_time=s_time.strftime("%H:%M"),
                end_time=e_time.strftime("%H:%M"),
                is_available=is_available,
            )
        )
    return result
