from typing import List
from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.database import get_db
from app.models.user import User
from app.schemas.admin import AdminAnalyticsOut, DoctorStatItem
from app.services.report_service import (
    export_appointments_csv,
    get_admin_analytics,
    get_doctor_wise_stats,
)

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/analytics", response_model=AdminAnalyticsOut)
def analytics(
    db: Session = Depends(get_db), _: User = Depends(get_current_admin)
):
    return get_admin_analytics(db)


@router.get("/doctors", response_model=List[DoctorStatItem])
def doctor_statistics(
    db: Session = Depends(get_db), _: User = Depends(get_current_admin)
):
    return get_doctor_wise_stats(db)


@router.get("/export/appointments.csv")
def download_appointments_csv(
    db: Session = Depends(get_db), _: User = Depends(get_current_admin)
):
    csv_data = export_appointments_csv(db)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=medibook_appointments_report.csv"},
    )
