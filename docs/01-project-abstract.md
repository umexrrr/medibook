# Project Abstract

**Project Title:** MediBook – Doctor Appointment Booking and Hospital Management System  
**Program:** B.Tech Computer Science & Engineering (7th Semester Major Project)

## Abstract

Healthcare clinics and multi-specialty hospitals frequently struggle with manual appointment scheduling, long patient waiting times, double-booked consultation slots, and fragmented patient records. **MediBook** is a full-stack web application engineered to digitize and streamline outpatient appointment booking and hospital administration.

The platform connects three primary user roles—**Patients**, **Doctors**, and **Administrators**—through dedicated, role-protected web portals built with **React.js (Vite)** and **Tailwind CSS**, backed by a modular **Python FastAPI** REST API and a normalized **PostgreSQL** relational database managed via **SQLAlchemy ORM** and **Alembic** migrations.

At the core of MediBook is a **transactional slot-based appointment booking engine** that dynamically computes available time slots from each doctor’s weekly working schedule, break windows, and blocked dates. Database-level unique constraints and row-level locking prevent concurrent double-bookings while supporting safe cancellation (which releases valid future slots) and rescheduling. Additional modules include in-app notifications with optional SMTP email delivery, consultation notes, digital prescriptions, a modular demo payment system (designed for future Razorpay integration), audit logging, and CSV analytics reporting.
