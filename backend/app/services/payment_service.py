import uuid
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import BadRequestException, NotFoundException
from app.models.appointment import Appointment
from app.models.payment import Payment


class PaymentGatewayInterface:
    """Modular payment gateway abstraction for Demo and future Razorpay integration."""

    def create_pending_payment(
        self, db: Session, *, appointment: Appointment, amount: float
    ) -> Payment:
        raise NotImplementedError

    def process_demo_payment(
        self, db: Session, *, payment: Payment, outcome: str, payment_method: str
    ) -> Payment:
        raise NotImplementedError


class DemoPaymentService(PaymentGatewayInterface):
    def create_pending_payment(
        self, db: Session, *, appointment: Appointment, amount: float
    ) -> Payment:
        tx_ref = f"DEMO-{uuid.uuid4().hex[:12].upper()}"
        payment = Payment(
            appointment_id=appointment.id,
            patient_id=appointment.patient_id,
            amount=amount,
            currency="INR",
            status="Pending",
            payment_method="demo_card",
            transaction_ref=tx_ref,
            provider="demo",
            is_demo=True,
            notes="Simulated demo payment record (not a real financial transaction).",
        )
        db.add(payment)
        return payment

    def process_demo_payment(
        self, db: Session, *, payment: Payment, outcome: str, payment_method: str
    ) -> Payment:
        if payment.status == "Success":
            raise BadRequestException("This appointment payment has already been completed.")
        if outcome not in ("success", "failure"):
            raise BadRequestException("Outcome must be 'success' or 'failure'.")

        payment.payment_method = payment_method
        if outcome == "success":
            payment.status = "Success"
            payment.notes = "Demo payment succeeded (simulated)."
        else:
            payment.status = "Failed"
            payment.notes = "Demo payment failed (simulated). You may retry."
        db.add(payment)
        return payment


def get_payment_service() -> PaymentGatewayInterface:
    # Future: if settings.PAYMENT_PROVIDER == "razorpay": return RazorpayPaymentService(...)
    _ = settings.PAYMENT_PROVIDER
    return DemoPaymentService()


def get_payment_for_appointment(db: Session, appointment_id: int) -> Payment:
    payment = (
        db.query(Payment)
        .filter(Payment.appointment_id == appointment_id)
        .order_by(Payment.id.desc())
        .first()
    )
    if not payment:
        raise NotFoundException("Payment record not found for this appointment.")
    return payment
