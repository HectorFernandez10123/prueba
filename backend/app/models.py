from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Date
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    role = Column(String(20), default="receptionist")  # admin, receptionist
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    speciality = Column(String(100), default="Ginecología y Obstetricia")
    phone = Column(String(30))
    cedula = Column(String(50))
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    appointments = relationship("Appointment", back_populates="doctor")


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False, index=True)
    phone = Column(String(30), nullable=False)  # Used for WhatsApp/SMS
    email = Column(String(150))
    birthdate = Column(Date)
    blood_type = Column(String(5))
    address = Column(String(255))
    # Obstetric fields
    last_menstrual_period = Column(Date)
    number_of_pregnancies = Column(Integer, default=0)
    number_of_deliveries = Column(Integer, default=0)
    number_of_abortions = Column(Integer, default=0)
    number_of_cesareans = Column(Integer, default=0)
    allergies = Column(Text)
    notes = Column(Text)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    appointments = relationship("Appointment", back_populates="patient")


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    datetime = Column(DateTime, nullable=False, index=True)
    type = Column(String(50), nullable=False)
    # consulta_general, control_prenatal, ultrasonido, papanicolaou,
    # planificacion_familiar, colposcopia, urgencia
    status = Column(String(20), default="programada")
    # programada, confirmada, cancelada, completada
    notes = Column(Text)
    cancellation_reason = Column(Text)
    reminder_24h_sent = Column(Boolean, default=False)
    reminder_1h_sent = Column(Boolean, default=False)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")
