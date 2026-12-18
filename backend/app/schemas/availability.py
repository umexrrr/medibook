from datetime import date, time
from typing import List, Optional
from pydantic import BaseModel, Field, model_validator


class AvailabilityRuleIn(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6)
    start_time: time
    end_time: time
    slot_duration_minutes: int = Field(30, ge=10, le=120)
    break_start_time: Optional[time] = None
    break_end_time: Optional[time] = None
    is_active: bool = True

    @model_validator(mode="after")
    def validate_times(self):
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        if (self.break_start_time is None) != (self.break_end_time is None):
            raise ValueError("Both break_start_time and break_end_time must be provided together")
        if self.break_start_time and self.break_end_time:
            if self.break_end_time <= self.break_start_time:
                raise ValueError("break_end_time must be after break_start_time")
            if self.break_start_time < self.start_time or self.break_end_time > self.end_time:
                raise ValueError("Break must fall within working hours")
        return self


class AvailabilityRuleOut(BaseModel):
    id: int
    doctor_id: int
    day_of_week: int
    start_time: time
    end_time: time
    slot_duration_minutes: int
    break_start_time: Optional[time] = None
    break_end_time: Optional[time] = None
    is_active: bool

    model_config = {"from_attributes": True}


class AvailabilityBulkUpdate(BaseModel):
    rules: List[AvailabilityRuleIn]


class BlockedDateCreate(BaseModel):
    blocked_date: date
    reason: Optional[str] = Field(None, max_length=255)


class BlockedDateOut(BaseModel):
    id: int
    doctor_id: int
    blocked_date: date
    reason: Optional[str] = None

    model_config = {"from_attributes": True}


class TimeSlotOut(BaseModel):
    start_time: str
    end_time: str
    is_available: bool
