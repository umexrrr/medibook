# Problem Statement and Objectives

## Problem Statement

Traditional clinic appointment systems rely heavily on phone calls, paper registers, or disconnected spreadsheets. This leads to:
1. **Double-booking and scheduling conflicts** when multiple receptionists or patients request the same time window.
2. **Lack of real-time visibility** into doctor working hours, break periods, and leave/blocked dates.
3. **High administrative overhead** in verifying doctor credentials, tracking appointment statuses, and generating operational reports.
4. **Fragmented patient history** where consultation notes and prescriptions are not linked to appointment records.

## Project Objectives

1. **Unified Multi-Role Platform:** Build separate, secure portals for Patients, Doctors, and Administrators backed by JWT authentication and Role-Based Access Control (RBAC).
2. **Conflict-Free Booking Engine:** Implement backend-validated slot generation and transactional booking with PostgreSQL unique constraints to guarantee zero double-bookings.
3. **Doctor Schedule Autonomy:** Enable approved doctors to configure working days, hours, slot durations, breaks, and blocked dates.
4. **Administrative Governance:** Provide administrators with doctor approval workflows, user account controls, specialization management, audit logs, and CSV reports.
5. **Production-Grade Engineering:** Follow modular software architecture, automated Pytest verification, and deployment readiness for Vercel and Render.
