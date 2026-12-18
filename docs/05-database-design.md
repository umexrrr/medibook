# Database Design

MediBook uses a normalized relational schema with **13 core tables** designed for PostgreSQL (with SQLAlchemy 2.0 ORM and Alembic migrations).

## Entities Overview

1. **`users`**: Stores authentication credentials (`email`, `password_hash`, `role`, `is_active`, `reset_token`, `reset_token_expires_at`).
2. **`patients`**: 1-to-1 extension of `users` for patient demographics (`date_of_birth`, `gender`, `blood_group`, `address`, `emergency_contact`, `medical_history_summary`).
3. **`specializations`**: Medical departments (`name`, `slug`, `description`, `icon_name`, `is_active`).
4. **`doctors`**: 1-to-1 extension of `users` linked to `specializations` (`qualifications`, `experience_years`, `consultation_fee`, `clinic_name`, `city`, `approval_status`, `is_featured`).
5. **`doctor_availability`**: Weekly schedule rules per doctor (`day_of_week`, `start_time`, `end_time`, `slot_duration_minutes`, `break_start_time`, `break_end_time`). Unique constraint on `(doctor_id, day_of_week)`.
6. **`blocked_dates`**: Specific dates when a doctor is unavailable. Unique constraint on `(doctor_id, blocked_date)`.
7. **`appointment_slots`**: Materialized slot locks (`doctor_id`, `slot_date`, `start_time`, `end_time`, `is_booked`). Unique constraint on `(doctor_id, slot_date, start_time)` prevents concurrent double-booking.
8. **`appointments`**: Core booking records (`appointment_code`, `patient_id`, `doctor_id`, `slot_id`, `appointment_date`, `start_time`, `end_time`, `status`, `reason_for_visit`, `consultation_notes`).
9. **`prescriptions`**: Linked 1-to-1 to `appointments` (`diagnosis`, `medications_json`, `instructions`, `follow_up_date`).
10. **`notifications`**: In-app notifications per `user_id` (`title`, `message`, `type`, `is_read`).
11. **`reviews`**: Patient ratings (1–5) and comments linked to completed appointments.
12. **`payments`**: Modular payment records (`appointment_id`, `amount`, `status`, `transaction_ref`, `provider`, `is_demo`).
13. **`audit_logs`**: Immutable administrative and security event trail (`actor_user_id`, `action`, `target_type`, `target_id`, `details`, `ip_address`).

## Entity-Relationship Summary

```text
users (1) ── (0..1) patients (1) ── (0..*) appointments
users (1) ── (0..1) doctors  (1) ── (0..*) appointments
specializations (1) ── (0..*) doctors
doctors (1) ── (0..*) doctor_availability
doctors (1) ── (0..*) blocked_dates
doctors (1) ── (0..*) appointment_slots (1) ── (0..*) appointments
appointments (1) ── (0..1) prescriptions
appointments (1) ── (0..1) reviews
appointments (1) ── (0..*) payments
```
