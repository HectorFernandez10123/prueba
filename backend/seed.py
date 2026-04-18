"""
Run once to create tables and seed initial data.
Usage: python seed.py
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, SessionLocal
from app.models import Base, User, Doctor, Patient
from app.auth import hash_password
from datetime import date


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Admin user
    if not db.query(User).filter(User.username == "admin").first():
        db.add(User(
            username="admin",
            password_hash=hash_password("admin123"),
            full_name="Administrador",
            role="admin",
        ))
        print("✅ Usuario admin creado (admin / admin123)")

    # Receptionist
    if not db.query(User).filter(User.username == "recepcion").first():
        db.add(User(
            username="recepcion",
            password_hash=hash_password("recepcion123"),
            full_name="Recepción",
            role="receptionist",
        ))
        print("✅ Usuario recepcion creado (recepcion / recepcion123)")

    # Sample doctor
    if not db.query(Doctor).first():
        db.add(Doctor(
            full_name="Dra. María González",
            speciality="Ginecología y Obstetricia",
            phone="+521234567890",
            cedula="12345678",
        ))
        print("✅ Médica de ejemplo creada")

    # Sample patient
    if not db.query(Patient).first():
        db.add(Patient(
            full_name="Ana López Martínez",
            phone="+521234567891",
            email="ana.lopez@ejemplo.com",
            birthdate=date(1990, 5, 15),
            blood_type="O+",
            number_of_pregnancies=2,
            number_of_deliveries=1,
            notes="Paciente de ejemplo",
        ))
        print("✅ Paciente de ejemplo creada")

    db.commit()
    db.close()
    print("\n🎉 Base de datos lista.")
    print("⚠️  Recuerda cambiar las contraseñas en producción.")


if __name__ == "__main__":
    seed()
