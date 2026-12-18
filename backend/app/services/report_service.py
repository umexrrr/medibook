import csv
import io
from collections import defaultdict
from typing import List
from sqlalchemy.orm import Session

from app.models.appointment import Appointment
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.payment import Payment
from app.schemas.admin import AdminAnalyticsOut, DoctorStatItem, MonthlyTrendItem
from app.utils.datetime_utils import app_now


def get_admin_analytics(db: Session) -> AdminAnalyticsOut:
    total_patients = db.query(Patient).count()
    total_doctors = db.query(Doctor).count()
    approved_doctors = db.query(Doctor).filter(Doctor.approval_status == "approved").count()
    pending_doctor_approvals = db.query(Doctor).filter(Doctor.approval_status == "pending").count()

    appointments = db.query(Appointment).all()
    today = app_now().date()

    total_appointments = len(appointments)
    pending_appointments = sum(1 for a in appointments if a.status == "Pending")
    confirmed_appointments = sum(1 for a in appointments if a.status == "Confirmed")
    completed_appointments = sum(1 for a in appointments if a.status == "Completed")
    cancelled_appointments = sum(1 for a in appointments if a.status == "Cancelled")
    rejected_appointments = sum(1 for a in appointments if a.status == "Rejected")
    todays_appointments = sum(1 for a in appointments if a.appointment_date == today)

    monthly_map: dict[str, dict[str, int]] = defaultdict(
        lambda: {"total": 0, "completed": 0, "cancelled": 0}
    )
    for appt in appointments:
        month_key = appt.appointment_date.strftime("%Y-%m")
        monthly_map[month_key]["total"] += 1
        if appt.status == "Completed":
            monthly_map[month_key]["completed"] += 1
        elif appt.status == "Cancelled":
            monthly_map[month_key]["cancelled"] += 1

    monthly_trends = [
        MonthlyTrendItem(
            month=m,
            total=vals["total"],
            completed=vals["completed"],
            cancelled=vals["cancelled"],
        )
        for m, vals in sorted(monthly_map.items())
    ]

    return AdminAnalyticsOut(
        total_patients=total_patients,
        total_doctors=total_doctors,
        approved_doctors=approved_doctors,
        pending_doctor_approvals=pending_doctor_approvals,
        total_appointments=total_appointments,
        pending_appointments=pending_appointments,
        confirmed_appointments=confirmed_appointments,
        completed_appointments=completed_appointments,
        cancelled_appointments=cancelled_appointments,
        rejected_appointments=rejected_appointments,
        todays_appointments=todays_appointments,
        monthly_trends=monthly_trends,
    )


def get_doctor_wise_stats(db: Session) -> List[DoctorStatItem]:
    doctors = db.query(Doctor).all()
    stats: List[DoctorStatItem] = []

    for doc in doctors:
        appts = doc.appointments
        total = len(appts)
        completed = sum(1 for a in appts if a.status == "Completed")
        cancelled = sum(1 for a in appts if a.status == "Cancelled")

        appt_ids = [a.id for a in appts]
        revenue = 0.0
        if appt_ids:
            success_payments = (
                db.query(Payment)
                .filter(
                    Payment.appointment_id.in_(appt_ids),
                    Payment.status == "Success",
                )
                .all()
            )
            revenue = sum(float(p.amount) for p in success_payments)

        stats.append(
            DoctorStatItem(
                doctor_id=doc.id,
                doctor_name=doc.user.full_name,
                specialization_name=doc.specialization.name,
                total_appointments=total,
                completed_appointments=completed,
                cancelled_appointments=cancelled,
                revenue_demo=round(revenue, 2),
            )
        )
    return stats


def export_appointments_csv(db: Session) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Appointment Code",
            "Date",
            "Start Time",
            "End Time",
            "Status",
            "Patient Name",
            "Patient Email",
            "Doctor Name",
            "Specialization",
            "Consultation Fee",
            "Created At",
        ]
    )

    appointments = (
        db.query(Appointment)
        .order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc())
        .all()
    )
    for appt in appointments:
        writer.writerow(
            [
                appt.appointment_code,
                appt.appointment_date.isoformat(),
                appt.start_time.strftime("%H:%M"),
                appt.end_time.strftime("%H:%M"),
                appt.status,
                appt.patient.user.full_name,
                appt.patient.user.email,
                appt.doctor.user.full_name,
                appt.doctor.specialization.name,
                f"{float(appt.doctor.consultation_fee):.2f}",
                appt.created_at.isoformat(),
            ]
        )
    return output.getvalue()
