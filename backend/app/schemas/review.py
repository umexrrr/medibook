from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    appointment_id: int
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = Field(None, max_length=1500)


class ReviewOut(BaseModel):
    id: int
    appointment_id: int
    patient_id: int
    patient_name: str
    doctor_id: int
    rating: int
    comment: Optional[str] = None
    is_demo: bool
    created_at: datetime
