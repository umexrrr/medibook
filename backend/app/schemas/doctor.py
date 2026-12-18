from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class DoctorOut(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    specialization_id: int
    specialization_name: str
    qualifications: str
    experience_years: int
    consultation_fee: float
    clinic_name: Optional[str] = None
    clinic_address: Optional[str] = None
    city: Optional[str] = None
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None
    approval_status: str
    is_featured: bool
    is_active: bool = True
    average_rating: float = 0.0
    review_count: int = 0
    created_at: datetime


class DoctorProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=20)
    specialization_id: Optional[int] = None
    qualifications: Optional[str] = Field(None, min_length=2, max_length=255)
    experience_years: Optional[int] = Field(None, ge=0, le=70)
    consultation_fee: Optional[float] = Field(None, ge=0, le=100000)
    clinic_name: Optional[str] = Field(None, max_length=200)
    clinic_address: Optional[str] = None
    city: Optional[str] = Field(None, max_length=100)
    bio: Optional[str] = None
    profile_image_url: Optional[str] = Field(None, max_length=500)


class DoctorAdminUpdate(DoctorProfileUpdate):
    approval_status: Optional[str] = Field(None, pattern="^(pending|approved|rejected|suspended)$")
    is_featured: Optional[bool] = None
    is_active: Optional[bool] = None
