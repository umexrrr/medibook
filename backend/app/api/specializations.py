import re
from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.core.exceptions import BadRequestException, ConflictException, NotFoundException
from app.database import get_db
from app.models.doctor import Doctor
from app.models.specialization import Specialization
from app.models.user import User
from app.schemas.specialization import (
    SpecializationCreate,
    SpecializationOut,
    SpecializationUpdate,
)
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/specializations", tags=["Specializations"])


def _slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


@router.get("", response_model=List[SpecializationOut])
def list_specializations(include_inactive: bool = False, db: Session = Depends(get_db)):
    query = db.query(Specialization)
    if not include_inactive:
        query = query.filter(Specialization.is_active.is_(True))
    specs = query.order_by(Specialization.name.asc()).all()

    results: List[SpecializationOut] = []
    for s in specs:
        approved_count = (
            db.query(Doctor)
            .filter(
                Doctor.specialization_id == s.id,
                Doctor.approval_status == "approved",
            )
            .count()
        )
        results.append(
            SpecializationOut(
                id=s.id,
                name=s.name,
                slug=s.slug,
                description=s.description,
                icon_name=s.icon_name,
                is_active=s.is_active,
                doctor_count=approved_count,
            )
        )
    return results


@router.post("", response_model=SpecializationOut, status_code=status.HTTP_201_CREATED)
def create_specialization(
    payload: SpecializationCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    slug = _slugify(payload.name)
    exists = (
        db.query(Specialization)
        .filter((Specialization.name == payload.name.strip()) | (Specialization.slug == slug))
        .first()
    )
    if exists:
        raise ConflictException("A specialization with this name already exists.")

    spec = Specialization(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        icon_name=payload.icon_name,
        is_active=payload.is_active,
    )
    db.add(spec)
    db.flush()
    log_audit_event(
        db,
        actor_user_id=admin_user.id,
        action="SPECIALIZATION_CREATED",
        target_type="specialization",
        target_id=spec.id,
        details=spec.name,
    )
    db.commit()
    db.refresh(spec)
    return SpecializationOut(
        id=spec.id,
        name=spec.name,
        slug=spec.slug,
        description=spec.description,
        icon_name=spec.icon_name,
        is_active=spec.is_active,
        doctor_count=0,
    )


@router.put("/{spec_id}", response_model=SpecializationOut)
def update_specialization(
    spec_id: int,
    payload: SpecializationUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    spec = db.get(Specialization, spec_id)
    if not spec:
        raise NotFoundException("Specialization not found.")

    if payload.name is not None:
        spec.name = payload.name.strip()
        spec.slug = _slugify(payload.name)
    if payload.description is not None:
        spec.description = payload.description
    if payload.icon_name is not None:
        spec.icon_name = payload.icon_name
    if payload.is_active is not None:
        spec.is_active = payload.is_active

    db.add(spec)
    log_audit_event(
        db,
        actor_user_id=admin_user.id,
        action="SPECIALIZATION_UPDATED",
        target_type="specialization",
        target_id=spec.id,
    )
    db.commit()
    db.refresh(spec)
    count = db.query(Doctor).filter(Doctor.specialization_id == spec.id, Doctor.approval_status == "approved").count()
    return SpecializationOut(
        id=spec.id,
        name=spec.name,
        slug=spec.slug,
        description=spec.description,
        icon_name=spec.icon_name,
        is_active=spec.is_active,
        doctor_count=count,
    )


@router.delete("/{spec_id}")
def delete_specialization(
    spec_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    spec = db.get(Specialization, spec_id)
    if not spec:
        raise NotFoundException("Specialization not found.")

    linked_doctors = db.query(Doctor).filter(Doctor.specialization_id == spec.id).count()
    if linked_doctors > 0:
        raise BadRequestException(
            f"Cannot delete specialization because {linked_doctors} doctor(s) are assigned to it."
        )

    db.delete(spec)
    log_audit_event(
        db,
        actor_user_id=admin_user.id,
        action="SPECIALIZATION_DELETED",
        target_type="specialization",
        target_id=spec_id,
    )
    db.commit()
    return {"message": "Specialization deleted successfully."}
