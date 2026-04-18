import { useEffect, useState, useCallback } from 'react'
import api from '../api/client'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const EMPTY = {
  full_name: '', phone: '', email: '', birthdate: '', blood_type: '',
  address: '', last_menstrual_period: '', number_of_pregnancies: 0,
  number_of_deliveries: 0, number_of_abortions: 0, number_of_cesareans: 0,
  allergies: '', notes: '',
}

function PatientModal({ patient, onClose, onSaved }) {
  const [form, setForm] = useState(patient ? {
    ...EMPTY,
    ...patient,
    birthdate: patient.birthdate || '',
    last_menstrual_period: patient.last_menstrual_period || '',
  } : EMPTY)
  const [saving, setSaving] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form }
      if (!payload.birthdate) delete payload.birthdate
      if (!payload.last_menstrual_period) delete payload.last_menstrual_period
      if (!payload.blood_type) delete payload.blood_type

      if (patient) {
        await api.put(`/patients/${patient.id}`, payload)
        toast.success('Paciente actualizada')
      } else {
        await api.post('/patients', payload)
        toast.success('Paciente registrada')
      }
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  const field = (label, key, type = 'text', props = {}) => (
    <div>
      <label className="label">{label}</label>
      <input className="input" type={type} value={form[key]} onChange={e => set(key, e.target.value)} {...props} />
    </div>
  )

  const numField = (label, key) => (
    <div>
      <label className="label">{label}</label>
      <input className="input" type="number" min="0" max="20" value={form[key]} onChange={e => set(key, parseInt(e.target.value) || 0)} />
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-semibold">{patient ? 'Editar paciente' : 'Nueva paciente'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">{field('Nombre completo *', 'full_name', 'text', { required: true, placeholder: 'Nombre y apellidos' })}</div>
            {field('Teléfono / WhatsApp *', 'phone', 'tel', { required: true, placeholder: '+52 1 xxx xxx xxxx' })}
            {field('Correo electrónico', 'email', 'email', { placeholder: 'opcional' })}
            {field('Fecha de nacimiento', 'birthdate', 'date')}
            <div>
              <label className="label">Tipo de sangre</label>
              <select className="input" value={form.blood_type} onChange={e => set('blood_type', e.target.value)}>
                <option value="">Seleccionar</option>
                {BLOOD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">{field('Dirección', 'address', 'text', { placeholder: 'Calle, colonia, ciudad' })}</div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Datos obstétricos</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {numField('Embarazos', 'number_of_pregnancies')}
              {numField('Partos', 'number_of_deliveries')}
              {numField('Abortos', 'number_of_abortions')}
              {numField('Cesáreas', 'number_of_cesareans')}
              <div className="col-span-2">{field('Fecha última menstruación', 'last_menstrual_period', 'date')}</div>
            </div>
          </div>

          <div>
            <label className="label">Alergias</label>
            <textarea className="input h-20 resize-none" placeholder="Medicamentos u otras alergias..." value={form.allergies} onChange={e => set('allergies', e.target.value)} />
          </div>
          <div>
            <label className="label">Notas adicionales</label>
            <textarea className="input h-20 resize-none" placeholder="Observaciones generales..." value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Guardando...' : patient ? 'Guardar cambios' : 'Registrar paciente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Patients() {
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null) // null | 'new' | patient object

  const load = useCallback(async () => {
    const { data } = await api.get('/patients', { params: { search: search || undefined } })
    setPatients(data)
  }, [search])

  useEffect(() => { load() }, [load])

  async function handleDelete(id) {
    if (!confirm('¿Desactivar esta paciente?')) return
    await api.delete(`/patients/${id}`)
    toast.success('Paciente desactivada')
    load()
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Pacientes</h1>
        <button className="btn-primary" onClick={() => setModal('new')}>+ Nueva paciente</button>
      </div>

      <div className="card">
        <div className="mb-4">
          <input
            className="input max-w-xs"
            placeholder="Buscar por nombre o teléfono..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 pr-4 font-medium text-gray-500">Nombre</th>
                <th className="text-left py-2 pr-4 font-medium text-gray-500">Teléfono</th>
                <th className="text-left py-2 pr-4 font-medium text-gray-500">Correo</th>
                <th className="text-left py-2 pr-4 font-medium text-gray-500">Nacimiento</th>
                <th className="text-left py-2 font-medium text-gray-500">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {patients.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-gray-400">Sin pacientes registradas</td></tr>
              )}
              {patients.map(p => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 pr-4 font-medium">{p.full_name}</td>
                  <td className="py-3 pr-4">{p.phone}</td>
                  <td className="py-3 pr-4 text-gray-500">{p.email || '—'}</td>
                  <td className="py-3 pr-4 text-gray-500">
                    {p.birthdate ? format(new Date(p.birthdate + 'T00:00'), 'dd/MM/yyyy') : '—'}
                  </td>
                  <td className="py-3 flex gap-2">
                    <button className="btn-secondary btn-sm" onClick={() => setModal(p)}>Editar</button>
                    <button className="btn btn-sm text-red-600 border border-red-200 hover:bg-red-50" onClick={() => handleDelete(p.id)}>
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <PatientModal
          patient={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load() }}
        />
      )}
    </div>
  )
}
