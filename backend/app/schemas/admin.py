from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class MonthlyTrendItem(BaseModel):
    month: str
    total: int
    completed: int
    cancelled: int


class DoctorStatItem(BaseModel):
    doctor_id: int
    doctor_name: str
    specialization_name: str
    total_appointments: int
    completed_appointments: int
    cancelled_appointments: int
    revenue_demo: float


class AdminAnalyticsOut(BaseModel):
    total_patients: int
    total_doctors: int
    approved_doctors: int
    pending_doctor_approvals: int
    total_appointments: int
    pending_appointments: int
    confirmed_appointments: int
    completed_appointments: int
    cancelled_appointments: int
    rejected_appointments: int
    todays_appointments: int
    monthly_trends: List[MonthlyTrendItem]


class AuditLogOut(BaseModel):
    id: int
    actor_user_id: Optional[int] = None
    actor_name: Optional[str] = None
    action: str
    target_type: str
    target_id: Optional[int] = None
    details: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime
