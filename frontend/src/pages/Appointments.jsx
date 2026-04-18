import { useEffect, useState, useCallback } from 'react'
import api from '../api/client'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

const TYPE_LABELS = {
  consulta_general: 'Consulta General',
  control_prenatal: 'Control Prenatal',
  ultrasonido: 'Ultrasonido',
  papanicolaou: 'Papanicolaou',
  planificacion_familiar: 'Planificación Familiar',
  colposcopia: 'Colposcopía',
  urgencia: 'Urgencia',
}

const STATUS_STYLES = {
  programada: 'bg-blue-100 text-blue-800',
  confirmada: 'bg-green-100 text-green-800',
  cancelada: 'bg-red-100 text-red-800',
  completada: 'bg-gray-100 text-gray-700',
}

function AppointmentModal({ appointment, doctors, onClose, onSaved }) {
  const [patients, setPatients] = useState([])
  const [patientSearch, setPatientSearch] = useState(appointment?.patient?.full_name || '')
  const [form, setForm] = useState({
    patient_id: appointment?.patient_id || '',
    doctor_id: appointment?.doctor_id || '',
    datetime: appointment?.datetime ? appointment.datetime.slice(0, 16) : '',
    type: appointment?.type || 'consulta_general',
    notes: appointment?.notes || '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (patientSearch.length >= 2) {
      api.get('/patients', { params: { search: patientSearch } }).then(r => setPatients(r.data))
    }
  }, [patientSearch])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.patient_id) { toast.error('Selecciona una paciente'); return }
    setSaving(true)
    try {
      const payload = { ...form, patient_id: +form.patient_id, doctor_id: +form.doctor_id }
      if (appointment) {
        await api.put(`/appointments/${appointment.id}`, payload)
        toast.success('Cita actualizada')
      } else {
        await api.post('/appointments', payload)
        toast.success('Cita agendada. Se envió confirmación a la paciente.')
      }
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-semibold">{appointment ? 'Editar cita' : 'Nueva cita'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Patient search */}
          <div className="relative">
            <label className="label">Paciente *</label>
            <input
              className="input"
              placeholder="Buscar paciente..."
              value={patientSearch}
              onChange={e => { setPatientSearch(e.target.value); set('patient_id', '') }}
              required={!form.patient_id}
            />
            {patients.length > 0 && !form.patient_id && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                {patients.map(p => (
                  <button key={p.id} type="button" className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 border-b last:border-0"
                    onClick={() => { set('patient_id', p.id); setPatientSearch(p.full_name); setPatients([]) }}>
                    <div className="font-medium">{p.full_name}</div>
                    <div className="text-gray-400 text-xs">{p.phone}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="label">Médica *</label>
            <select className="input" value={form.doctor_id} onChange={e => set('doctor_id', e.target.value)} required>
              <option value="">Seleccionar médica</option>
              {doctors.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Fecha y hora *</label>
            <input className="input" type="datetime-local" value={form.datetime} onChange={e => set('datetime', e.target.value)} required />
          </div>

          <div>
            <label className="label">Tipo de cita *</label>
            <select className="input" value={form.type} onChange={e => set('type', e.target.value)} required>
              {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Notas</label>
            <textarea className="input h-20 resize-none" placeholder="Indicaciones, observaciones..." value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Guardando...' : appointment ? 'Guardar cambios' : 'Agendar cita'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CancelModal({ appointment, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCancel() {
    setLoading(true)
    try {
      await api.post(`/appointments/${appointment.id}/cancel`, { cancellation_reason: reason })
      toast.success('Cita cancelada. Se notificó a la paciente.')
      onDone()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al cancelar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold mb-1">Cancelar cita</h2>
        <p className="text-sm text-gray-500 mb-4">
          Cita de <strong>{appointment.patient?.full_name}</strong> el{' '}
          {format(new Date(appointment.datetime), "d 'de' MMMM 'a las' HH:mm", { locale: es })}
        </p>
        <div className="mb-4">
          <label className="label">Motivo de cancelación (opcional)</label>
          <textarea className="input h-20 resize-none" placeholder="Ej: Médica no disponible, paciente solicita..." value={reason} onChange={e => setReason(e.target.value)} />
        </div>
        <p className="text-xs text-gray-400 mb-4">Se enviará un mensaje de WhatsApp/SMS a la paciente.</p>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="btn-secondary">Volver</button>
          <button onClick={handleCancel} disabled={loading} className="btn-danger">
            {loading ? 'Cancelando...' : 'Confirmar cancelación'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Appointments() {
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [filters, setFilters] = useState({ dateFrom: '', dateTo: '', doctorId: '', status: '' })
  const [modal, setModal] = useState(null)    // null | 'new' | apt object
  const [cancelModal, setCancelModal] = useState(null)

  const load = useCallback(async () => {
    const params = {}
    if (filters.dateFrom) params.date_from = filters.dateFrom
    if (filters.dateTo) params.date_to = filters.dateTo
    if (filters.doctorId) params.doctor_id = filters.doctorId
    if (filters.status) params.status = filters.status
    const { data } = await api.get('/appointments', { params })
    setAppointments(data)
  }, [filters])

  useEffect(() => {
    api.get('/doctors').then(r => setDoctors(r.data)).catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  async function sendReminder(apt) {
    try {
      await api.post(`/appointments/${apt.id}/send-reminder`)
      toast.success(`Recordatorio enviado a ${apt.patient?.full_name}`)
    } catch (err) {
      toast.error('Error enviando recordatorio')
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Citas</h1>
        <button className="btn-primary" onClick={() => setModal('new')}>+ Nueva cita</button>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="label text-xs">Desde</label>
            <input className="input text-sm py-1.5" type="date" value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))} />
          </div>
          <div>
            <label className="label text-xs">Hasta</label>
            <input className="input text-sm py-1.5" type="date" value={filters.dateTo} onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))} />
          </div>
          <div>
            <label className="label text-xs">Médica</label>
            <select className="input text-sm py-1.5" value={filters.doctorId} onChange={e => setFilters(f => ({ ...f, doctorId: e.target.value }))}>
              <option value="">Todas</option>
              {doctors.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">Estado</label>
            <select className="input text-sm py-1.5" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
              <option value="">Todos</option>
              <option value="programada">Programada</option>
              <option value="confirmada">Confirmada</option>
              <option value="cancelada">Cancelada</option>
              <option value="completada">Completada</option>
            </select>
          </div>
          <div className="flex items-end">
            <button className="btn-secondary text-sm py-1.5" onClick={() => setFilters({ dateFrom: '', dateTo: '', doctorId: '', status: '' })}>
              Limpiar
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left py-2 pr-3 font-medium text-gray-500">Fecha y hora</th>
              <th className="text-left py-2 pr-3 font-medium text-gray-500">Paciente</th>
              <th className="text-left py-2 pr-3 font-medium text-gray-500">Médica</th>
              <th className="text-left py-2 pr-3 font-medium text-gray-500">Tipo</th>
              <th className="text-left py-2 pr-3 font-medium text-gray-500">Estado</th>
              <th className="text-left py-2 font-medium text-gray-500">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {appointments.length === 0 && (
              <tr><td colSpan={6} className="py-8 text-center text-gray-400">Sin citas</td></tr>
            )}
            {appointments.map(apt => (
              <tr key={apt.id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-3 pr-3 font-medium whitespace-nowrap">
                  {format(new Date(apt.datetime), "dd/MM/yyyy HH:mm")}
                </td>
                <td className="py-3 pr-3">
                  <div>{apt.patient?.full_name}</div>
                  <div className="text-xs text-gray-400">{apt.patient?.phone}</div>
                </td>
                <td className="py-3 pr-3 text-gray-600">{apt.doctor?.full_name}</td>
                <td className="py-3 pr-3">{TYPE_LABELS[apt.type] || apt.type}</td>
                <td className="py-3 pr-3">
                  <span className={`badge ${STATUS_STYLES[apt.status] || 'bg-gray-100 text-gray-700'}`}>
                    {apt.status}
                  </span>
                </td>
                <td className="py-3">
                  <div className="flex gap-1.5 flex-wrap">
                    {apt.status !== 'cancelada' && apt.status !== 'completada' && (
                      <>
                        <button className="btn-secondary btn-sm" onClick={() => setModal(apt)}>Editar</button>
                        <button className="btn btn-sm border border-orange-200 text-orange-600 hover:bg-orange-50" onClick={() => sendReminder(apt)}>
                          Recordar
                        </button>
                        <button className="btn btn-sm border border-red-200 text-red-600 hover:bg-red-50" onClick={() => setCancelModal(apt)}>
                          Cancelar
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <AppointmentModal
          appointment={modal === 'new' ? null : modal}
          doctors={doctors}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load() }}
        />
      )}

      {cancelModal && (
        <CancelModal
          appointment={cancelModal}
          onClose={() => setCancelModal(null)}
          onDone={() => { setCancelModal(null); load() }}
        />
      )}
    </div>
  )
}
