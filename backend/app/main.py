from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.api import (
    admin,
    appointments,
    auth,
    availability,
    doctors,
    notifications,
    patients,
    payments,
    reports,
    reviews,
    specializations,
)
from app.core.config import settings
from app.database import Base, SessionLocal, engine, get_db
from app.models.appointment import Appointment
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.specialization import Specialization
from app.utils.seed import seed_database


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="MediBook API",
    description="MediBook – Doctor Appointment Booking and Hospital Management System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}


@app.get(f"{settings.API_V1_PREFIX}/public/stats", tags=["System"])
def get_public_platform_stats(db: Session = Depends(get_db)):
    """Real database-backed statistics for the public homepage."""
    return {
        "approved_doctors": db.query(Doctor).filter(Doctor.approval_status == "approved").count(),
        "registered_patients": db.query(Patient).count(),
        "specializations": db.query(Specialization).filter(Specialization.is_active.is_(True)).count(),
        "total_appointments": db.query(Appointment).count(),
        "completed_appointments": db.query(Appointment).filter(Appointment.status == "Completed").count(),
    }


for router_module in (
    auth,
    specializations,
    doctors,
    patients,
    availability,
    appointments,
    notifications,
    payments,
    reviews,
    admin,
    reports,
):
    app.include_router(router_module.router, prefix=settings.API_V1_PREFIX)
