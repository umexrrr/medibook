from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class DemoPaymentAction(BaseModel):
    outcome: str = Field(..., pattern="^(success|failure)$")
    payment_method: str = Field("demo_card", max_length=50)


class PaymentOut(BaseModel):
    id: int
    appointment_id: int
    appointment_code: Optional[str] = None
    patient_id: int
    amount: float
    currency: str
    status: str
    payment_method: str
    transaction_ref: str
    provider: str
    is_demo: bool
    notes: Optional[str] = None
    created_at: datetime
