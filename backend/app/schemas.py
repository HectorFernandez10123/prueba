from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, date


# ── Auth ──────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(BaseModel):
    id: int
    username: str
    full_name: str
    role: str

    model_config = {"from_attributes": True}


# ── Doctor ────────────────────────────────────────────────────────────────────

class DoctorBase(BaseModel):
    full_name: str
    speciality: str = "Ginecología y Obstetricia"
    phone: Optional[str] = None
    cedula: Optional[str] = None


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    full_name: Optional[str] = None
    speciality: Optional[str] = None
    phone: Optional[str] = None
    cedula: Optional[str] = None
    active: Optional[bool] = None


class DoctorOut(DoctorBase):
    id: int
    active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Patient ───────────────────────────────────────────────────────────────────

class PatientBase(BaseModel):
    full_name: str
    phone: str
    email: Optional[str] = None
    birthdate: Optional[date] = None
    blood_type: Optional[str] = None
    address: Optional[str] = None
    last_menstrual_period: Optional[date] = None
    number_of_pregnancies: Optional[int] = 0
    number_of_deliveries: Optional[int] = 0
    number_of_abortions: Optional[int] = 0
    number_of_cesareans: Optional[int] = 0
    allergies: Optional[str] = None
    notes: Optional[str] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    birthdate: Optional[date] = None
    blood_type: Optional[str] = None
    address: Optional[str] = None
    last_menstrual_period: Optional[date] = None
    number_of_pregnancies: Optional[int] = None
    number_of_deliveries: Optional[int] = None
    number_of_abortions: Optional[int] = None
    number_of_cesareans: Optional[int] = None
    allergies: Optional[str] = None
    notes: Optional[str] = None
    active: Optional[bool] = None


class PatientOut(PatientBase):
    id: int
    active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PatientWithAppointments(PatientOut):
    appointments: list["AppointmentOut"] = []


# ── Appointment ───────────────────────────────────────────────────────────────

APPOINTMENT_TYPES = [
    "consulta_general",
    "control_prenatal",
    "ultrasonido",
    "papanicolaou",
    "planificacion_familiar",
    "colposcopia",
    "urgencia",
]

APPOINTMENT_STATUSES = ["programada", "confirmada", "cancelada", "completada"]


class AppointmentBase(BaseModel):
    patient_id: int
    doctor_id: int
    datetime: datetime
    type: str
    notes: Optional[str] = None


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    doctor_id: Optional[int] = None
    datetime: Optional[datetime] = None
    type: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class AppointmentCancel(BaseModel):
    cancellation_reason: Optional[str] = None


class AppointmentOut(BaseModel):
    id: int
    patient_id: int
    doctor_id: int
    datetime: datetime
    type: str
    status: str
    notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    reminder_24h_sent: bool
    reminder_1h_sent: bool
    created_at: datetime
    patient: Optional[PatientOut] = None
    doctor: Optional[DoctorOut] = None

    model_config = {"from_attributes": True}


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_patients: int
    todays_appointments: int
    week_appointments: int
    pending_this_week: int


TokenResponse.model_rebuild()
PatientWithAppointments.model_rebuild()
