from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from apscheduler.schedulers.background import BackgroundScheduler
from datetime import datetime, timedelta
import logging

from .database import engine, SessionLocal, Base
from .routers import auth, patients, appointments, doctors
from .services import notifications
from . import models

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

scheduler = BackgroundScheduler()


def send_scheduled_reminders():
    """Checks and sends automated appointment reminders."""
    db = SessionLocal()
    try:
        now = datetime.utcnow()

        # 24h reminders: appointments between 23h and 25h from now
        window_24h_start = now + timedelta(hours=23)
        window_24h_end = now + timedelta(hours=25)
        apts_24h = (
            db.query(models.Appointment)
            .filter(
                models.Appointment.datetime >= window_24h_start,
                models.Appointment.datetime <= window_24h_end,
                models.Appointment.status.notin_(["cancelada", "completada"]),
                models.Appointment.reminder_24h_sent == False,
            )
            .all()
        )
        for apt in apts_24h:
            sent = notifications.send_reminder_24h(
                apt.patient.full_name, apt.patient.phone,
                apt.doctor.full_name, apt.datetime, apt.type,
            )
            if sent:
                apt.reminder_24h_sent = True
        db.commit()

        # 1h reminders: appointments between 55min and 65min from now
        window_1h_start = now + timedelta(minutes=55)
        window_1h_end = now + timedelta(minutes=65)
        apts_1h = (
            db.query(models.Appointment)
            .filter(
                models.Appointment.datetime >= window_1h_start,
                models.Appointment.datetime <= window_1h_end,
                models.Appointment.status.notin_(["cancelada", "completada"]),
                models.Appointment.reminder_1h_sent == False,
            )
            .all()
        )
        for apt in apts_1h:
            sent = notifications.send_reminder_1h(
                apt.patient.full_name, apt.patient.phone,
                apt.doctor.full_name, apt.datetime, apt.type,
            )
            if sent:
                apt.reminder_1h_sent = True
        db.commit()

        if apts_24h or apts_1h:
            logger.info(f"Reminders sent: {len(apts_24h)} (24h), {len(apts_1h)} (1h)")
    except Exception as e:
        logger.error(f"Error in scheduler: {e}")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    scheduler.add_job(send_scheduled_reminders, "interval", minutes=15, id="reminders")
    scheduler.start()
    logger.info("Scheduler started")
    yield
    scheduler.shutdown()
    logger.info("Scheduler stopped")


app = FastAPI(
    title="Consultorio Ginecológico CRM",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(doctors.router)
app.include_router(patients.router)
app.include_router(appointments.router)


@app.get("/health")
def health():
    return {"status": "ok"}
