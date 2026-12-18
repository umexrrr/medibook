from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_patient
from app.database import get_db
from app.models.patient import Patient
from app.schemas.patient import PatientProfileOut, PatientProfileUpdate

router = APIRouter(prefix="/patients", tags=["Patients"])


def _to_patient_out(patient: Patient) -> PatientProfileOut:
    return PatientProfileOut(
        id=patient.id,
        user_id=patient.user_id,
        full_name=patient.user.full_name,
        email=patient.user.email,
        phone=patient.user.phone,
        date_of_birth=patient.date_of_birth,
        gender=patient.gender,
        blood_group=patient.blood_group,
        address=patient.address,
        emergency_contact=patient.emergency_contact,
        medical_history_summary=patient.medical_history_summary,
        created_at=patient.created_at,
    )


@router.get("/me/profile", response_model=PatientProfileOut)
def get_my_profile(patient: Patient = Depends(get_current_patient)):
    return _to_patient_out(patient)


@router.put("/me/profile", response_model=PatientProfileOut)
def update_my_profile(
    payload: PatientProfileUpdate,
    patient: Patient = Depends(get_current_patient),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        patient.user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        patient.user.phone = payload.phone
    if payload.date_of_birth is not None:
        patient.date_of_birth = payload.date_of_birth
    if payload.gender is not None:
        patient.gender = payload.gender
    if payload.blood_group is not None:
        patient.blood_group = payload.blood_group
    if payload.address is not None:
        patient.address = payload.address
    if payload.emergency_contact is not None:
        patient.emergency_contact = payload.emergency_contact
    if payload.medical_history_summary is not None:
        patient.medical_history_summary = payload.medical_history_summary

    db.add(patient.user)
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return _to_patient_out(patient)
