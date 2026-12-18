from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_patient
from app.core.exceptions import ForbiddenException, NotFoundException
from app.database import get_db
from app.models.appointment import Appointment
from app.models.patient import Patient
from app.models.payment import Payment
from app.schemas.payment import DemoPaymentAction, PaymentOut
from app.services.payment_service import get_payment_for_appointment, get_payment_service

router = APIRouter(prefix="/payments", tags=["Payments (Demo Module)"])


def _serialize_payment(p: Payment, db: Session) -> PaymentOut:
    appt = db.get(Appointment, p.appointment_id)
    return PaymentOut(
        id=p.id,
        appointment_id=p.appointment_id,
        appointment_code=appt.appointment_code if appt else None,
        patient_id=p.patient_id,
        amount=float(p.amount),
        currency=p.currency,
        status=p.status,
        payment_method=p.payment_method,
        transaction_ref=p.transaction_ref,
        provider=p.provider,
        is_demo=p.is_demo,
        notes=p.notes,
        created_at=p.created_at,
    )


@router.get("/my", response_model=List[PaymentOut])
def list_my_payments(
    patient: Patient = Depends(get_current_patient), db: Session = Depends(get_db)
):
    payments = (
        db.query(Payment)
        .filter(Payment.patient_id == patient.id)
        .order_by(Payment.created_at.desc())
        .all()
    )
    return [_serialize_payment(p, db) for p in payments]


@router.post("/appointment/{appointment_id}/demo-pay", response_model=PaymentOut)
def process_demo_payment(
    appointment_id: int,
    payload: DemoPaymentAction,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise NotFoundException("Appointment not found.")
    if appt.patient_id != patient.id:
        raise ForbiddenException("You can only pay for your own appointments.")

    payment = get_payment_for_appointment(db, appointment_id)
    service = get_payment_service()
    updated = service.process_demo_payment(
        db, payment=payment, outcome=payload.outcome, payment_method=payload.payment_method
    )
    db.commit()
    db.refresh(updated)
    return _serialize_payment(updated, db)
