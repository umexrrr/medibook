from typing import Callable
from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenException, UnauthorizedException
from app.core.security import decode_access_token
from app.database import get_db
from app.models.doctor import Doctor
from app.models.patient import Patient
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)
) -> User:
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise UnauthorizedException("Invalid or expired authentication token.")

    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError):
        raise UnauthorizedException("Invalid token subject.")

    user = db.get(User, user_id)
    if not user:
        raise UnauthorizedException("User account no longer exists.")
    if not user.is_active:
        raise ForbiddenException("Your account has been deactivated. Contact support.")
    return user


def require_roles(*allowed_roles: str) -> Callable[[User], User]:
    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise ForbiddenException("Insufficient permissions for this resource.")
        return current_user

    return _checker


def get_current_patient(
    current_user: User = Depends(require_roles("patient")),
    db: Session = Depends(get_db),
) -> Patient:
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    if not patient:
        raise ForbiddenException("Patient profile not found.")
    return patient


def get_current_doctor(
    current_user: User = Depends(require_roles("doctor")),
    db: Session = Depends(get_db),
) -> Doctor:
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        raise ForbiddenException("Doctor profile not found.")
    return doctor


def get_current_admin(
    current_user: User = Depends(require_roles("admin")),
) -> User:
    return current_user
