# CRM Consultorio Ginecológico

App web para gestión de pacientes y citas médicas con notificaciones por WhatsApp/SMS.

## Características

- **Pacientes** — Registro completo con datos obstétricos (embarazos, partos, FUM, etc.)
- **Citas** — Agendar, editar, cancelar con notificación automática a la paciente
- **Recordatorios automáticos** — WhatsApp 24h y 1h antes de cada cita
- **Múltiples médicas** — Gestión de agenda por doctor
- **Login seguro** — JWT con roles admin/recepción
- **WhatsApp/SMS** — Vía Twilio (modo simulado si no hay credenciales)

---

## Inicio rápido

### 1. Backend

```bash
cd backend

# Instalar dependencias
pip install -r requirements.txt

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus datos (Twilio es opcional para pruebas)

# Crear base de datos y datos iniciales
python seed.py

# Iniciar servidor
uvicorn app.main:app --reload
```

El backend queda en `http://localhost:8000`.
Documentación API: `http://localhost:8000/docs`

### 2. Frontend

```bash
cd frontend

npm install
npm run dev
```

El frontend queda en `http://localhost:5173`.

---

## Credenciales iniciales

| Usuario | Contraseña | Rol |
|---------|-----------|-----|
| `admin` | `admin123` | Administrador |
| `recepcion` | `recepcion123` | Recepcionista |

> **Importante:** Cambia las contraseñas después del primer login en producción.

---

## Configurar WhatsApp (Twilio)

1. Crea cuenta en [twilio.com](https://www.twilio.com) (gratis para pruebas)
2. En la consola Twilio activa el **WhatsApp Sandbox**
3. Copia tu `Account SID` y `Auth Token`
4. Edita `backend/.env`:

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=tu_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
CLINIC_NAME=Tu Consultorio
CLINIC_PHONE=+52155XXXXXXXX
```

Sin credenciales, los mensajes se muestran en la consola del servidor (modo simulado).

---

## Tipos de cita disponibles

- Consulta General
- Control Prenatal
- Ultrasonido
- Papanicolaou
- Planificación Familiar
- Colposcopía
- Urgencia

---

## Estructura del proyecto

```
backend/
  app/
    main.py          # FastAPI + scheduler de recordatorios
    models.py        # Modelos SQLAlchemy
    schemas.py       # Validación Pydantic
    auth.py          # JWT + bcrypt
    routers/         # Endpoints REST
    services/
      notifications.py  # Twilio WhatsApp/SMS
  seed.py            # Datos iniciales

frontend/
  src/
    pages/           # Dashboard, Pacientes, Citas, Médicos
    components/      # Layout, modales
    api/client.js    # Axios con JWT
    contexts/        # AuthContext
```
