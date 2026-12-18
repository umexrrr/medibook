# MediBook – Doctor Appointment Booking and Hospital Management System

**B.Tech Computer Science Engineering – 7th Semester Major Project**

MediBook is a full-stack healthcare appointment management platform connecting **Patients**, **Doctors**, and **Administrators** with a real-time slot-based booking engine, role-based access control, normalized relational database schema, and interactive analytics.

---

## Key Features

### Public Website
- **10 Public Pages**: Home, About Us, Find Doctors, Medical Specializations, How It Works, Contact Us, Login, Register, Privacy Policy, Terms & Conditions.
- **Live Doctor Search**: Filter approved doctors by name, clinic, city, specialization, day availability, and consultation fee.
- **Database-Driven Platform Stats**: Homepage statistics are queried directly from the backend database.

### Patient Module
- JWT authentication (Register, Login, Logout, Forgot Password, Reset Password).
- Patient Dashboard with upcoming, completed, and cancelled appointment counts.
- Real-time slot discovery and booking with unique appointment codes (`MB-YYYYMMDD-XXXXXX`).
- Cancel, reschedule, download appointment confirmation slip, view digital prescriptions, and submit reviews.
- Demo Payment Module (Pending / Success / Failed) with modular Razorpay-ready backend interface.

### Doctor Module
- Doctor registration requiring Administrator approval before becoming publicly bookable.
- Weekly availability configuration (working days, start/end hours, slot duration, break windows) and blocked dates.
- Appointment lifecycle management: Accept, Reject, Complete, Cancel, Consultation Notes, and Digital Prescriptions.
- Strict patient data isolation (doctors can only view patients booked under them).

### Administrator Module
- Analytics Dashboard with monthly booking trends (Recharts).
- Doctor approval/rejection, suspension, and profile management.
- Patient directory, global appointment search/filter, and specialization CRUD.
- Doctor-wise reports and CSV export (`/api/reports/export/appointments.csv`).
- Security & Admin Audit Logs.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React.js (Vite), JavaScript, Tailwind CSS, React Router, Axios, Recharts |
| **Backend** | Python 3.13, FastAPI, SQLAlchemy ORM, Pydantic v2, Alembic |
| **Security** | JWT (`python-jose`), `bcrypt` password hashing, RBAC, Ownership checks, Rate limiting |
| **Database** | PostgreSQL (with `psycopg` driver; SQLite fallback supported for local dev without Postgres) |
| **Testing** | Pytest + FastAPI `TestClient` |

---

## Project Structure

```text
├── backend/
│   ├── alembic/              # Database migrations
│   ├── app/
│   │   ├── api/              # REST API routers
│   │   ├── core/             # Config, JWT security, exceptions, rate limiter
│   │   ├── models/           # 13 normalized SQLAlchemy ORM models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/         # Booking engine, slot generator, payments, reports, audit
│   │   ├── tests/            # Pytest suite
│   │   ├── utils/            # Seed script & timezone helpers
│   │   ├── database.py
│   │   └── main.py
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── context/          # AuthContext & ToastContext
│   │   ├── layouts/          # Public, Patient, Doctor, Admin layouts
│   │   ├── pages/            # Public, Patient, Doctor, Admin pages
│   │   ├── routes/           # Role-protected routing
│   │   ├── services/         # Axios API client
│   │   └── utils/            # Formatters
│   └── package.json
└── docs/                     # Academic project documentation
```

---

## Installation & Local Setup

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

#### Database Configuration
- **PostgreSQL (Recommended):** Set `DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/medibook` in `backend/.env`.
- **Local SQLite Fallback:** If PostgreSQL is not installed locally, `DATABASE_URL=sqlite:///./medibook.db` works out of the box.

#### Run Migrations & Seed Demo Data
```bash
alembic upgrade head
python -m app.utils.seed
```

#### Start Backend Server
```bash
uvicorn app.main:app --reload --port 8000
```
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
- Frontend URL: `http://localhost:5173`

---

## Demo Accounts (Seeded Data)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@medibook.demo` | `Admin@123` |
| **Doctor (Approved)** | `aarav.sharma@medibook.demo` | `Doctor@123` |
| **Doctor (Pending Approval)** | `pending.doctor@medibook.demo` | `Doctor@123` |
| **Patient** | `patient1@medibook.demo` | `Patient@123` |

*(10 approved doctors, 1 pending doctor, 6 specializations, 15 demo patients, and sample appointments are seeded.)*

---

## Running Automated Tests

```bash
cd backend
pytest -v
```

---

## Deployment Guide

- **Database:** Provision a managed PostgreSQL instance (Render Postgres, Neon, or Supabase) and copy its connection string.
- **Backend (Render):** Deploy `backend/` as a Python Web Service with build command `pip install -r requirements.txt && alembic upgrade head` and start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `DATABASE_URL`, `SECRET_KEY`, and `BACKEND_CORS_ORIGINS`.
- **Frontend (Vercel):** Deploy `frontend/` with framework preset **Vite**, build command `npm run build`, output directory `dist`, and environment variable `VITE_API_BASE_URL=https://<your-backend-url>/api`.
