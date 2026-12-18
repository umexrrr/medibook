# Use Case Descriptions

## UC-01: Patient Appointment Booking
- **Actor:** Authenticated Patient
- **Precondition:** Doctor is `approved` and `is_active = True`.
- **Main Flow:**
  1. Patient selects a doctor and target date.
  2. System generates available slots from `doctor_availability`, excluding `blocked_dates`, break windows, past times, and active bookings.
  3. Patient selects an open slot and submits booking.
  4. Backend validates rules, locks/claims `appointment_slots` row, creates `appointments` record (`Pending`) and `payments` record (`Pending`, Demo), and sends notifications to patient and doctor.
- **Alternate Flow:** If another user booked the slot concurrently, backend returns `409 Conflict`.

## UC-02: Doctor Approval by Administrator
- **Actor:** Administrator
- **Main Flow:**
  1. Doctor registers; `approval_status` defaults to `pending`.
  2. Admin reviews pending doctors in `/admin/doctors` and clicks **Approve**.
  3. Backend updates `approval_status = 'approved'`, logs an `AuditLog` entry, and notifies the doctor.

## UC-03: Appointment Cancellation & Slot Release
- **Actor:** Patient or Doctor
- **Main Flow:**
  1. Actor requests cancellation of a `Pending` or `Confirmed` appointment.
  2. Backend verifies ownership, sets `status = 'Cancelled'`, and sets `appointment_slots.is_booked = False`.
  3. Future slot becomes available again for other patients.

## UC-04: Appointment Rescheduling
- **Actor:** Patient
- **Main Flow:**
  1. Patient selects a new future date and available slot.
  2. Backend validates and claims the new slot, releases the old slot, updates the appointment, and notifies both parties.
