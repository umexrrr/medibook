# Functional and Non-Functional Requirements

## Functional Requirements

### 1. Public & Discovery
- Public pages: Home, About Us, Find Doctors, Medical Specializations, How It Works, Contact Us, Login, Register, Privacy Policy, Terms & Conditions.
- Search and filter approved doctors by name, clinic, city, specialization, available day, and maximum consultation fee.

### 2. Patient Module
- Registration, login, logout, forgot-password, and reset-password workflows.
- View upcoming, completed, and cancelled appointments.
- Book future slots, cancel appointments, reschedule appointments, and download confirmation slips.
- View digital prescriptions, submit reviews on completed appointments, and simulate demo payments.

### 3. Doctor Module
- Doctor registration requiring administrator approval before public listing.
- Manage doctor profile (qualifications, specialization, experience, fee, clinic details, bio).
- Configure weekly working hours, slot duration, breaks, and blocked dates.
- Accept, reject, complete, or cancel appointments; add consultation notes and prescriptions.
- View only patients who have booked appointments with that doctor.

### 4. Administrator Module
- View database-backed analytics and monthly appointment trends.
- Approve, reject, edit, or suspend doctor accounts.
- Manage patients, specializations, and global appointments.
- Export appointment reports to CSV and inspect security audit logs.

## Non-Functional Requirements
- **Security:** `bcrypt` password hashing, signed JWT tokens, RBAC, ownership verification, ORM-based SQL injection protection, CORS, and rate limiting on auth endpoints.
- **Reliability:** Atomic database transactions for booking and rescheduling.
- **Responsiveness:** Mobile, tablet, laptop, and desktop support via Tailwind CSS.
- **Maintainability:** Clear separation of API routes, Pydantic schemas, service layer, and ORM models.
