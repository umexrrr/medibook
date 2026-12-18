# System Architecture

## Architectural Pattern

MediBook follows a **Client–Server 3-Tier Modular Architecture**:

1. **Presentation Tier (Frontend):**
   - Built with **React 18 + Vite + Tailwind CSS**.
   - Organized into role-specific layouts (`PublicLayout`, `PatientLayout`, `DoctorLayout`, `AdminLayout`) and protected routes (`ProtectedRoute`).
   - Communicates with the backend via a centralized **Axios** client (`src/services/api.js`) that attaches JWT Bearer tokens automatically.

2. **Application Tier (Backend):**
   - Built with **FastAPI** and **Pydantic v2**.
   - Clean separation of concerns:
     - `app/api/`: HTTP route handlers and dependency injection (`deps.py`).
     - `app/services/`: Business logic (`booking_service.py`, `slot_service.py`, `payment_service.py`, `report_service.py`, `notification_service.py`, `audit_service.py`).
     - `app/core/`: Configuration, JWT/bcrypt security, exceptions, and in-memory rate limiting.

3. **Data Tier (Database):**
   - **SQLAlchemy 2.0 ORM** models with **Alembic** schema migrations.
   - Configured for **PostgreSQL** in production (`psycopg` driver) with row-level locking (`SELECT ... FOR UPDATE`) and unique constraints.
