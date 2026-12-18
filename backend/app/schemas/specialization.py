from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class SpecializationOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    icon_name: str
    is_active: bool
    doctor_count: int = 0

    model_config = {"from_attributes": True}


class SpecializationCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = None
    icon_name: str = Field("Stethoscope", max_length=60)
    is_active: bool = True


class SpecializationUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    description: Optional[str] = None
    icon_name: Optional[str] = Field(None, max_length=60)
    is_active: Optional[bool] = None
