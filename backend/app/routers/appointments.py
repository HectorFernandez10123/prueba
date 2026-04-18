from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime, date

from ..database import get_db
from ..models import Appointment, Patient, Doctor
from ..schemas import (
    AppointmentCreate, AppointmentUpdate, AppointmentOut,
    AppointmentCancel, DashboardStats,
)
from ..auth import get_current_user
from ..models import User
from ..services import notifications

router = APIRouter(prefix="/appointments", tags=["appointments"])


def _load(db: Session, apt_id: int) -> Appointment:
    apt = (
        db.query(Appointment)
        .options(joinedload(Appointment.patient), joinedload(Appointment.doctor))
        .filter(Appointment.id == apt_id)
        .first()
    )
    if not apt:
        raise HTTPException(status_code=404, detail="Cita no encontrada")
    return apt


@router.get("", response_model=List[AppointmentOut])
def list_appointments(
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    doctor_id: Optional[int] = None,
    status: Optional[str] = None,
    patient_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(Appointment).options(
        joinedload(Appointment.patient), joinedload(Appointment.doctor)
    )
    if date_from:
        q = q.filter(Appointment.datetime >= datetime.combine(date_from, datetime.min.time()))
    if date_to:
        q = q.filter(Appointment.datetime <= datetime.combine(date_to, datetime.max.time()))
    if doctor_id:
        q = q.filter(Appointment.doctor_id == doctor_id)
    if status:
        q = q.filter(Appointment.status == status)
    if patient_id:
        q = q.filter(Appointment.patient_id == patient_id)
    return q.order_by(Appointment.datetime).offset(skip).limit(limit).all()


@router.post("", response_model=AppointmentOut)
def create_appointment(
    data: AppointmentCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient = db.query(Patient).filter(Patient.id == data.patient_id, Patient.active == True).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Paciente no encontrada")
    doctor = db.query(Doctor).filter(Doctor.id == data.doctor_id, Doctor.active == True).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Médico no encontrado")

    apt = Appointment(**data.model_dump(), created_by=current_user.id)
    db.add(apt)
    db.commit()
    db.refresh(apt)

    background_tasks.add_task(
        notifications.send_confirmation,
        patient.full_name, patient.phone, doctor.full_name,
        apt.datetime, apt.type,
    )

    return _load(db, apt.id)


@router.get("/dashboard", response_model=DashboardStats)
def dashboard_stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    from ..models import Patient as P
    today = date.today()
    week_start = datetime.combine(today, datetime.min.time())
    week_end_day = today.replace(day=today.day + (6 - today.weekday()))
    week_end = datetime.combine(week_end_day, datetime.max.time())

    total_patients = db.query(P).filter(P.active == True).count()

    todays_start = datetime.combine(today, datetime.min.time())
    todays_end = datetime.combine(today, datetime.max.time())
    todays_apts = db.query(Appointment).filter(
        Appointment.datetime >= todays_start,
        Appointment.datetime <= todays_end,
        Appointment.status.notin_(["cancelada"]),
    ).count()

    week_apts = db.query(Appointment).filter(
        Appointment.datetime >= week_start,
        Appointment.datetime <= week_end,
        Appointment.status.notin_(["cancelada"]),
    ).count()

    pending_week = db.query(Appointment).filter(
        Appointment.datetime >= week_start,
        Appointment.datetime <= week_end,
        Appointment.status == "programada",
    ).count()

    return DashboardStats(
        total_patients=total_patients,
        todays_appointments=todays_apts,
        week_appointments=week_apts,
        pending_this_week=pending_week,
    )


@router.get("/today", response_model=List[AppointmentOut])
def todays_appointments(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    today = date.today()
    start = datetime.combine(today, datetime.min.time())
    end = datetime.combine(today, datetime.max.time())
    return (
        db.query(Appointment)
        .options(joinedload(Appointment.patient), joinedload(Appointment.doctor))
        .filter(Appointment.datetime >= start, Appointment.datetime <= end)
        .order_by(Appointment.datetime)
        .all()
    )


@router.get("/{appointment_id}", response_model=AppointmentOut)
def get_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return _load(db, appointment_id)


@router.put("/{appointment_id}", response_model=AppointmentOut)
def update_appointment(
    appointment_id: int,
    data: AppointmentUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    apt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not apt:
        raise HTTPException(status_code=404, detail="Cita no encontrada")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(apt, field, value)
    db.commit()
    return _load(db, apt.id)


@router.post("/{appointment_id}/cancel", response_model=AppointmentOut)
def cancel_appointment(
    appointment_id: int,
    data: AppointmentCancel,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    apt = _load(db, appointment_id)
    if apt.status == "cancelada":
        raise HTTPException(status_code=400, detail="La cita ya está cancelada")

    apt.status = "cancelada"
    apt.cancellation_reason = data.cancellation_reason
    db.commit()

    background_tasks.add_task(
        notifications.send_cancellation,
        apt.patient.full_name, apt.patient.phone, apt.doctor.full_name,
        apt.datetime, data.cancellation_reason or "",
    )

    return _load(db, apt.id)


@router.post("/{appointment_id}/send-reminder", response_model=AppointmentOut)
def send_manual_reminder(
    appointment_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    apt = _load(db, appointment_id)
    if apt.status == "cancelada":
        raise HTTPException(status_code=400, detail="No se puede enviar recordatorio a cita cancelada")

    background_tasks.add_task(
        notifications.send_reminder_24h,
        apt.patient.full_name, apt.patient.phone, apt.doctor.full_name,
        apt.datetime, apt.type,
    )
    return apt
