from datetime import timedelta
from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
    UnauthorizedException,
)
from app.core.rate_limit import auth_rate_limiter
from app.core.security import (
    create_access_token,
    generate_reset_token,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.specialization import Specialization
from app.models.user import User
from app.schemas.auth import (
    DoctorRegisterRequest,
    ForgotPasswordRequest,
    LoginRequest,
    PatientRegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserOut,
)
from app.services.audit_service import log_audit_event
from app.services.email_service import send_email_notification
from app.services.notification_service import create_notification
from app.utils.datetime_utils import utc_now

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register/patient", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_patient(
    payload: PatientRegisterRequest, request: Request, db: Session = Depends(get_db)
):
    auth_rate_limiter.check(request, "register")
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise ConflictException("An account with this email already exists.")

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        role="patient",
        is_active=True,
    )
    db.add(user)
    db.flush()

    patient = Patient(
        user_id=user.id,
        date_of_birth=payload.date_of_birth,
        gender=payload.gender,
        blood_group=payload.blood_group,
    )
    db.add(patient)
    db.flush()

    create_notification(
        db,
        user_id=user.id,
        title="Welcome to MediBook",
        message="Your patient account is ready. Browse verified doctors and book your first appointment.",
        notif_type="welcome",
        send_email=False,
    )
    log_audit_event(
        db,
        actor_user_id=user.id,
        action="PATIENT_REGISTERED",
        target_type="user",
        target_id=user.id,
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/register/doctor", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_doctor(
    payload: DoctorRegisterRequest, request: Request, db: Session = Depends(get_db)
):
    auth_rate_limiter.check(request, "register")
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise ConflictException("An account with this email already exists.")

    spec = db.get(Specialization, payload.specialization_id)
    if not spec or not spec.is_active:
        raise NotFoundException("Selected medical specialization not found.")

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        role="doctor",
        is_active=True,
    )
    db.add(user)
    db.flush()

    doctor = Doctor(
        user_id=user.id,
        specialization_id=spec.id,
        qualifications=payload.qualifications.strip(),
        experience_years=payload.experience_years,
        consultation_fee=payload.consultation_fee,
        clinic_name=payload.clinic_name,
        clinic_address=payload.clinic_address,
        city=payload.city,
        bio=payload.bio,
        approval_status="pending",
    )
    db.add(doctor)
    db.flush()

    create_notification(
        db,
        user_id=user.id,
        title="Doctor Registration Submitted",
        message="Your doctor profile is pending administrator approval before becoming publicly bookable.",
        notif_type="account",
        send_email=False,
    )
    log_audit_event(
        db,
        actor_user_id=user.id,
        action="DOCTOR_REGISTERED",
        target_type="doctor",
        target_id=doctor.id,
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    auth_rate_limiter.check(request, "login")
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedException("Invalid email or password.")
    if not user.is_active:
        raise ForbiddenException("Your account is deactivated. Please contact an administrator.")

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)):
    return {"message": "Logged out successfully."}


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)
):
    auth_rate_limiter.check(request, "forgot_password")
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    response_payload = {
        "message": "If an account with that email exists, password reset instructions have been generated."
    }
    if not user:
        return response_payload

    token = generate_reset_token()
    user.reset_token = token
    user.reset_token_expires_at = utc_now() + timedelta(hours=1)
    db.add(user)
    db.commit()

    send_email_notification(
        user.email,
        "[MediBook] Password Reset Request",
        f"Use this token to reset your password (valid for 1 hour): {token}",
    )

    # In development/demo mode, include reset_token hint when SMTP is not configured
    from app.core.config import settings
    if settings.DEBUG and not settings.SMTP_HOST:
        response_payload["demo_reset_token"] = token

    return response_payload


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == payload.token).first()
    if not user or not user.reset_token_expires_at:
        raise BadRequestException("Invalid or expired password reset token.")

    now = utc_now()
    expires = user.reset_token_expires_at
    if expires.tzinfo is None:
        from datetime import timezone
        expires = expires.replace(tzinfo=timezone.utc)

    if expires < now:
        raise BadRequestException("Password reset token has expired.")

    user.password_hash = hash_password(payload.new_password)
    user.reset_token = None
    user.reset_token_expires_at = None
    db.add(user)
    log_audit_event(
        db,
        actor_user_id=user.id,
        action="PASSWORD_RESET",
        target_type="user",
        target_id=user.id,
    )
    db.commit()
    return {"message": "Password has been reset successfully."}
