import os
import logging
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("notifications")

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_WHATSAPP_FROM = os.getenv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886")
TWILIO_SMS_FROM = os.getenv("TWILIO_SMS_FROM", "")
CLINIC_NAME = os.getenv("CLINIC_NAME", "Consultorio Ginecológico")
CLINIC_PHONE = os.getenv("CLINIC_PHONE", "")

_MOCK_MODE = not (TWILIO_ACCOUNT_SID.startswith("AC") and TWILIO_AUTH_TOKEN)


def _format_phone_whatsapp(phone: str) -> str:
    phone = phone.strip().replace(" ", "").replace("-", "")
    if not phone.startswith("+"):
        phone = "+" + phone
    return f"whatsapp:{phone}"


def send_whatsapp(to_phone: str, message: str) -> bool:
    if _MOCK_MODE:
        logger.info(f"[MOCK WhatsApp → {to_phone}]\n{message}")
        print(f"\n📱 [MOCK WhatsApp → {to_phone}]\n{message}\n")
        return True
    try:
        from twilio.rest import Client
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        client.messages.create(
            body=message,
            from_=TWILIO_WHATSAPP_FROM,
            to=_format_phone_whatsapp(to_phone),
        )
        logger.info(f"WhatsApp enviado a {to_phone}")
        return True
    except Exception as e:
        logger.error(f"Error enviando WhatsApp a {to_phone}: {e}")
        return False


def send_sms(to_phone: str, message: str) -> bool:
    if _MOCK_MODE:
        logger.info(f"[MOCK SMS → {to_phone}]\n{message}")
        print(f"\n📲 [MOCK SMS → {to_phone}]\n{message}\n")
        return True
    if not TWILIO_SMS_FROM:
        logger.warning("TWILIO_SMS_FROM no configurado, omitiendo SMS")
        return False
    try:
        from twilio.rest import Client
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        phone = to_phone.strip().replace(" ", "")
        if not phone.startswith("+"):
            phone = "+" + phone
        client.messages.create(body=message, from_=TWILIO_SMS_FROM, to=phone)
        logger.info(f"SMS enviado a {to_phone}")
        return True
    except Exception as e:
        logger.error(f"Error enviando SMS a {to_phone}: {e}")
        return False


def notify(to_phone: str, message: str) -> bool:
    """Try WhatsApp first, fall back to SMS."""
    if send_whatsapp(to_phone, message):
        return True
    return send_sms(to_phone, message)


def _fmt_datetime(dt: datetime) -> tuple[str, str]:
    months = ["ene", "feb", "mar", "abr", "may", "jun",
              "jul", "ago", "sep", "oct", "nov", "dic"]
    fecha = f"{dt.day} de {months[dt.month - 1]} de {dt.year}"
    hora = dt.strftime("%I:%M %p")
    return fecha, hora


APPOINTMENT_TYPE_LABELS = {
    "consulta_general": "Consulta General",
    "control_prenatal": "Control Prenatal",
    "ultrasonido": "Ultrasonido",
    "papanicolaou": "Papanicolaou",
    "planificacion_familiar": "Planificación Familiar",
    "colposcopia": "Colposcopía",
    "urgencia": "Urgencia",
}


def send_confirmation(patient_name: str, phone: str, doctor_name: str,
                      apt_datetime: datetime, apt_type: str) -> bool:
    fecha, hora = _fmt_datetime(apt_datetime)
    tipo = APPOINTMENT_TYPE_LABELS.get(apt_type, apt_type)
    msg = (
        f"Hola {patient_name}, su cita de *{tipo}* con {doctor_name} "
        f"el {fecha} a las {hora} ha sido confirmada. ✅\n\n"
        f"📍 {CLINIC_NAME}"
        + (f"\n📞 {CLINIC_PHONE}" if CLINIC_PHONE else "")
    )
    return notify(phone, msg)


def send_reminder_24h(patient_name: str, phone: str, doctor_name: str,
                      apt_datetime: datetime, apt_type: str) -> bool:
    fecha, hora = _fmt_datetime(apt_datetime)
    tipo = APPOINTMENT_TYPE_LABELS.get(apt_type, apt_type)
    msg = (
        f"🔔 Recordatorio: {patient_name}, tiene cita de *{tipo}* mañana "
        f"{fecha} a las {hora} con {doctor_name}.\n\n"
        f"📍 {CLINIC_NAME}"
        + (f"\n📞 Para cancelar: {CLINIC_PHONE}" if CLINIC_PHONE else "")
    )
    return notify(phone, msg)


def send_reminder_1h(patient_name: str, phone: str, doctor_name: str,
                     apt_datetime: datetime, apt_type: str) -> bool:
    _, hora = _fmt_datetime(apt_datetime)
    tipo = APPOINTMENT_TYPE_LABELS.get(apt_type, apt_type)
    msg = (
        f"⏰ {patient_name}, su cita de *{tipo}* con {doctor_name} "
        f"es en 1 hora ({hora}). ¡Los esperamos!\n\n"
        f"📍 {CLINIC_NAME}"
    )
    return notify(phone, msg)


def send_cancellation(patient_name: str, phone: str, doctor_name: str,
                      apt_datetime: datetime, reason: str = "") -> bool:
    fecha, hora = _fmt_datetime(apt_datetime)
    msg = (
        f"Su cita del {fecha} a las {hora} con {doctor_name} ha sido cancelada."
    )
    if reason:
        msg += f"\nMotivo: {reason}"
    msg += (
        f"\n\nPara reagendar, contáctenos:\n📍 {CLINIC_NAME}"
        + (f"\n📞 {CLINIC_PHONE}" if CLINIC_PHONE else "")
    )
    return notify(phone, msg)
