import { useEffect, useState, useCallback } from 'react'
import api from '../api/client'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'

const EMPTY = { full_name: '', speciality: 'Ginecología y Obstetricia', phone: '', cedula: '' }

function DoctorModal({ doctor, onClose, onSaved }) {
  const [form, setForm] = useState(doctor ? { ...EMPTY, ...doctor } : EMPTY)
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      if (doctor) {
        await api.put(`/doctors/${doctor.id}`, form)
        toast.success('Médica actualizada')
      } else {
        await api.post('/doctors', form)
        toast.success('Médica registrada')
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
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{doctor ? 'Editar médica' : 'Nueva médica'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Nombre completo *</label>
            <input className="input" value={form.full_name} onChange={e => set('full_name', e.target.value)} required placeholder="Dra. Nombre Apellido" />
          </div>
          <div>
            <label className="label">Especialidad</label>
            <input className="input" value={form.speciality} onChange={e => set('speciality', e.target.value)} />
          </div>
          <div>
            <label className="label">Teléfono</label>
            <input className="input" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+52 1 xxx xxx xxxx" />
          </div>
          <div>
            <label className="label">Cédula profesional</label>
            <input className="input" value={form.cedula} onChange={e => set('cedula', e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Guardando...' : doctor ? 'Guardar cambios' : 'Registrar médica'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Doctors() {
  const [doctors, setDoctors] = useState([])
  const [modal, setModal] = useState(null)
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const load = useCallback(() => {
    api.get('/doctors', { params: { active_only: false } }).then(r => setDoctors(r.data)).catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  async function toggleActive(doctor) {
    await api.put(`/doctors/${doctor.id}`, { active: !doctor.active })
    toast.success(doctor.active ? 'Médica desactivada' : 'Médica activada')
    load()
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Médicas</h1>
        {isAdmin && <button className="btn-primary" onClick={() => setModal('new')}>+ Nueva médica</button>}
      </div>

      <div className="card">
        {doctors.length === 0 && (
          <p className="text-center text-gray-400 py-8">Sin médicas registradas</p>
        )}
        <div className="divide-y divide-gray-100">
          {doctors.map(d => (
            <div key={d.id} className="flex items-center justify-between py-4">
              <div>
                <div className="font-medium text-gray-900">{d.full_name}</div>
                <div className="text-sm text-gray-500">{d.speciality}</div>
                {d.phone && <div className="text-xs text-gray-400">{d.phone}</div>}
                {d.cedula && <div className="text-xs text-gray-400">Cédula: {d.cedula}</div>}
              </div>
              <div className="flex items-center gap-3">
                <span className={`badge ${d.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {d.active ? 'Activa' : 'Inactiva'}
                </span>
                {isAdmin && (
                  <>
                    <button className="btn-secondary btn-sm" onClick={() => setModal(d)}>Editar</button>
                    <button className="btn btn-sm border border-gray-200 text-gray-600 hover:bg-gray-50" onClick={() => toggleActive(d)}>
                      {d.active ? 'Desactivar' : 'Activar'}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {modal && (
        <DoctorModal
          doctor={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load() }}
        />
      )}
    </div>
  )
}
