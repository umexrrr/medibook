import json
from datetime import date, time, timedelta
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database import SessionLocal
from app.models.appointment import Appointment
from app.models.availability import AppointmentSlot, BlockedDate, DoctorAvailability
from app.models.doctor import Doctor
from app.models.notification import Notification
from app.models.patient import Patient
from app.models.payment import Payment
from app.models.prescription import Prescription
from app.models.review import Review
from app.models.specialization import Specialization
from app.models.user import User
from app.utils.datetime_utils import app_now


DEMO_SPECIALIZATIONS = [
    ("Cardiology", "cardiology", "Heart, blood vessels, and cardiovascular care.", "HeartPulse"),
    ("Dermatology", "dermatology", "Skin, hair, and nail diagnostics and treatments.", "Sparkles"),
    ("Orthopedics", "orthopedics", "Bone, joint, spine, and sports injury specialists.", "Bone"),
    ("Pediatrics", "pediatrics", "Comprehensive healthcare for infants, children, and adolescents.", "Baby"),
    ("Neurology", "neurology", "Brain, spinal cord, and nervous system care.", "Brain"),
    ("General Medicine", "general-medicine", "Primary care, preventive health, and chronic disease management.", "Stethoscope"),
]

DEMO_DOCTORS = [
    ("Dr. Aarav Sharma", "aarav.sharma@medibook.demo", "Cardiology", "MD, DM (Cardiology)", 14, 1200, "MediBook Heart Institute", "12 MG Road, Indore", "Indore", True),
    ("Dr. Priya Nair", "priya.nair@medibook.demo", "Dermatology", "MBBS, MD (Dermatology)", 9, 800, "Radiance Skin Clinic", "45 Residency Area, Indore", "Indore", True),
    ("Dr. Vikram Deshmukh", "vikram.deshmukh@medibook.demo", "Orthopedics", "MBBS, MS (Ortho)", 12, 1000, "Apex Bone & Joint Center", "88 Vijay Nagar, Indore", "Indore", True),
    ("Dr. Ananya Verma", "ananya.verma@medibook.demo", "Pediatrics", "MBBS, MD (Pediatrics)", 11, 700, "Little Steps Children Hospital", "22 Palasia Square, Indore", "Indore", True),
    ("Dr. Rohan Kulkarni", "rohan.kulkarni@medibook.demo", "Neurology", "MD, DM (Neurology)", 15, 1500, "NeuroCare Specialty Clinic", "101 South Tukoganj, Indore", "Indore", False),
    ("Dr. Meera Iyer", "meera.iyer@medibook.demo", "General Medicine", "MBBS, MD (Internal Medicine)", 8, 500, "MediBook Primary Care", "14 Sapna Sangeeta Road, Indore", "Indore", False),
    ("Dr. Siddharth Joshi", "siddharth.joshi@medibook.demo", "Cardiology", "MBBS, DNB (Cardiology)", 10, 1100, "Pulse Cardiac Care", "77 AB Road, Indore", "Indore", False),
    ("Dr. Kavita Rao", "kavita.rao@medibook.demo", "Dermatology", "MBBS, DDVL", 7, 750, "ClearSkin Medical Center", "33 Saket Nagar, Indore", "Indore", False),
    ("Dr. Arjun Mehta", "arjun.mehta@medibook.demo", "Orthopedics", "MBBS, D.Ortho, MS", 13, 950, "OrthoPlus Clinic", "90 Scheme 54, Indore", "Indore", False),
    ("Dr. Neha Kapoor", "neha.kapoor@medibook.demo", "General Medicine", "MBBS, DNB (Family Medicine)", 6, 450, "WellLife Family Clinic", "55 Geeta Bhawan, Indore", "Indore", False),
]


def seed_database(db: Session) -> None:
    if db.query(User).filter(User.email == "admin@medibook.demo").first():
        return

    # 1. Admin
    admin_user = User(
        email="admin@medibook.demo",
        password_hash=hash_password("Admin@123"),
        full_name="MediBook Administrator (Demo)",
        phone="+91-9000000001",
        role="admin",
        is_active=True,
    )
    db.add(admin_user)
    db.flush()

    # 2. Specializations
    spec_map: dict[str, Specialization] = {}
    for name, slug, desc, icon in DEMO_SPECIALIZATIONS:
        spec = Specialization(name=name, slug=slug, description=desc, icon_name=icon, is_active=True)
        db.add(spec)
        db.flush()
        spec_map[name] = spec

    # 3. 10 Approved Demo Doctors + 1 Pending Demo Doctor
    doctor_pw = hash_password("Doctor@123")
    doctors: list[Doctor] = []
    for idx, (full_name, email, spec_name, qual, exp, fee, clinic, addr, city, featured) in enumerate(DEMO_DOCTORS, start=1):
        u = User(
            email=email,
            password_hash=doctor_pw,
            full_name=full_name,
            phone=f"+91-9800000{idx:03d}",
            role="doctor",
            is_active=True,
        )
        db.add(u)
        db.flush()
        doc = Doctor(
            user_id=u.id,
            specialization_id=spec_map[spec_name].id,
            qualifications=qual,
            experience_years=exp,
            consultation_fee=fee,
            clinic_name=clinic,
            clinic_address=addr,
            city=city,
            bio=f"[Demo Profile] {full_name} is a board-certified {spec_name} specialist with {exp} years of clinical experience.",
            approval_status="approved",
            is_featured=featured,
        )
        db.add(doc)
        db.flush()
        doctors.append(doc)

        # Configure Mon-Sat (0..5) availability 09:00-17:00 with lunch break 13:00-14:00
        for day in range(6):
            db.add(
                DoctorAvailability(
                    doctor_id=doc.id,
                    day_of_week=day,
                    start_time=time(9, 0),
                    end_time=time(17, 0),
                    slot_duration_minutes=30,
                    break_start_time=time(13, 0),
                    break_end_time=time(14, 0),
                    is_active=True,
                )
            )

    # Pending doctor for admin approval demonstration
    pending_doc_user = User(
        email="pending.doctor@medibook.demo",
        password_hash=doctor_pw,
        full_name="Dr. Kabir Malhotra (Demo Pending)",
        phone="+91-9800000999",
        role="doctor",
        is_active=True,
    )
    db.add(pending_doc_user)
    db.flush()
    db.add(
        Doctor(
            user_id=pending_doc_user.id,
            specialization_id=spec_map["Neurology"].id,
            qualifications="MBBS, MD (Neurology)",
            experience_years=5,
            consultation_fee=900,
            clinic_name="Metro Neuro Center",
            clinic_address="19 Race Course Road, Indore",
            city="Indore",
            bio="[Demo Profile] Pending approval demonstration account.",
            approval_status="pending",
            is_featured=False,
        )
    )

    # 4. 15 Demo Patients
    patient_pw = hash_password("Patient@123")
    patients: list[Patient] = []
    blood_groups = ["A+", "B+", "O+", "AB+", "O-"]
    genders = ["Male", "Female", "Other"]
    for i in range(1, 16):
        u = User(
            email=f"patient{i}@medibook.demo",
            password_hash=patient_pw,
            full_name=f"Demo Patient {i}",
            phone=f"+91-9700000{i:03d}",
            role="patient",
            is_active=True,
        )
        db.add(u)
        db.flush()
        p = Patient(
            user_id=u.id,
            date_of_birth=date(1990 + (i % 12), (i % 12) + 1, (i % 25) + 1),
            gender=genders[i % 3],
            blood_group=blood_groups[i % 5],
            address=f"Demo Street {i}, Indore, MP",
            emergency_contact=f"+91-9600000{i:03d}",
            medical_history_summary="[Demo Record] No known severe allergies.",
        )
        db.add(p)
        db.flush()
        patients.append(p)

    # 5. Sample Appointments (Past Completed, Future Confirmed, Future Pending, Cancelled)
    today = app_now().date()
    future_day_1 = today + timedelta(days=2)
    if future_day_1.weekday() == 6:
        future_day_1 += timedelta(days=1)
    future_day_2 = today + timedelta(days=3)
    if future_day_2.weekday() == 6:
        future_day_2 += timedelta(days=1)
    past_day = today - timedelta(days=5)

    # Add a blocked date 10 days from now for Doctor 1
    db.add(
        BlockedDate(
            doctor_id=doctors[0].id,
            blocked_date=today + timedelta(days=10),
            reason="Medical Conference (Demo)",
        )
    )

    # Completed past appointment + Prescription + Demo Review
    completed_appt = Appointment(
        appointment_code="MB-DEMO-0001",
        patient_id=patients[0].id,
        doctor_id=doctors[0].id,
        appointment_date=past_day,
        start_time=time(10, 0),
        end_time=time(10, 30),
        status="Completed",
        reason_for_visit="Routine cardiac checkup (Demo)",
        consultation_notes="[Demo] Blood pressure normal. Advised regular exercise.",
    )
    db.add(completed_appt)
    db.flush()

    db.add(
        Payment(
            appointment_id=completed_appt.id,
            patient_id=patients[0].id,
            amount=float(doctors[0].consultation_fee),
            currency="INR",
            status="Success",
            payment_method="demo_upi",
            transaction_ref="DEMO-SEED-0001",
            provider="demo",
            is_demo=True,
            notes="Seeded demo payment record.",
        )
    )
    db.add(
        Prescription(
            appointment_id=completed_appt.id,
            doctor_id=doctors[0].id,
            patient_id=patients[0].id,
            diagnosis="Mild Hypertension - Controlled (Demo)",
            medications_json=json.dumps([
                {"name": "Vitamin D3 60K", "dosage": "1 capsule", "frequency": "Once weekly", "duration": "8 weeks"}
            ]),
            instructions="Maintain low-sodium diet and 30 min daily walk.",
            follow_up_date=today + timedelta(days=30),
        )
    )
    db.add(
        Review(
            appointment_id=completed_appt.id,
            patient_id=patients[0].id,
            doctor_id=doctors[0].id,
            rating=5,
            comment="[Demo Review] Very thorough consultation and clear explanation.",
            is_demo=True,
        )
    )

    # Future Confirmed appointment
    slot_conf = AppointmentSlot(
        doctor_id=doctors[1].id,
        slot_date=future_day_1,
        start_time=time(11, 0),
        end_time=time(11, 30),
        is_booked=True,
    )
    db.add(slot_conf)
    db.flush()
    conf_appt = Appointment(
        appointment_code="MB-DEMO-0002",
        patient_id=patients[1].id,
        doctor_id=doctors[1].id,
        slot_id=slot_conf.id,
        appointment_date=future_day_1,
        start_time=time(11, 0),
        end_time=time(11, 30),
        status="Confirmed",
        reason_for_visit="Skin allergy follow-up (Demo)",
    )
    db.add(conf_appt)
    db.flush()
    db.add(
        Payment(
            appointment_id=conf_appt.id,
            patient_id=patients[1].id,
            amount=float(doctors[1].consultation_fee),
            currency="INR",
            status="Success",
            payment_method="demo_card",
            transaction_ref="DEMO-SEED-0002",
            provider="demo",
            is_demo=True,
            notes="Seeded demo payment record.",
        )
    )

    # Future Pending appointment
    slot_pend = AppointmentSlot(
        doctor_id=doctors[0].id,
        slot_date=future_day_2,
        start_time=time(14, 30),
        end_time=time(15, 0),
        is_booked=True,
    )
    db.add(slot_pend)
    db.flush()
    pend_appt = Appointment(
        appointment_code="MB-DEMO-0003",
        patient_id=patients[0].id,
        doctor_id=doctors[0].id,
        slot_id=slot_pend.id,
        appointment_date=future_day_2,
        start_time=time(14, 30),
        end_time=time(15, 0),
        status="Pending",
        reason_for_visit="Annual ECG review (Demo)",
    )
    db.add(pend_appt)
    db.flush()
    db.add(
        Payment(
            appointment_id=pend_appt.id,
            patient_id=patients[0].id,
            amount=float(doctors[0].consultation_fee),
            currency="INR",
            status="Pending",
            payment_method="demo_card",
            transaction_ref="DEMO-SEED-0003",
            provider="demo",
            is_demo=True,
            notes="Seeded demo payment record.",
        )
    )

    # Cancelled appointment
    canc_appt = Appointment(
        appointment_code="MB-DEMO-0004",
        patient_id=patients[2].id,
        doctor_id=doctors[2].id,
        appointment_date=future_day_1,
        start_time=time(15, 0),
        end_time=time(15, 30),
        status="Cancelled",
        reason_for_visit="Knee pain consultation (Demo)",
        cancellation_reason="Schedule conflict (Demo)",
        cancelled_by="patient",
    )
    db.add(canc_appt)
    db.flush()

    db.add(
        Notification(
            user_id=patients[0].user_id,
            title="Welcome to MediBook",
            message="Explore verified doctors and manage your appointments online.",
            type="welcome",
        )
    )

    db.commit()


if __name__ == "__main__":
    db = SessionLocal()
    try:
        seed_database(db)
        print("Database seeded successfully with demo data.")
    finally:
        db.close()
