import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
  completada: 'bg-gray-100 text-gray-800',
}

function StatCard({ label, value, icon, color }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${color}`}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        <div className="text-sm text-gray-500">{label}</div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [todayApts, setTodayApts] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([api.get('/appointments/dashboard'), api.get('/appointments/today')])
      .then(([s, t]) => {
        setStats(s.data)
        setTodayApts(t.data)
      })
      .catch(() => toast.error('Error cargando datos'))
  }, [])

  const today = format(new Date(), "EEEE d 'de' MMMM yyyy", { locale: es })

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 capitalize">{today}</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-secondary" onClick={() => navigate('/pacientes')}>
            + Nueva paciente
          </button>
          <button className="btn-primary" onClick={() => navigate('/citas')}>
            + Nueva cita
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total pacientes" value={stats?.total_patients ?? '—'} icon="👩" color="bg-pink-50" />
        <StatCard label="Citas hoy" value={stats?.todays_appointments ?? '—'} icon="📅" color="bg-blue-50" />
        <StatCard label="Citas esta semana" value={stats?.week_appointments ?? '—'} icon="🗓️" color="bg-purple-50" />
        <StatCard label="Por confirmar" value={stats?.pending_this_week ?? '—'} icon="⏳" color="bg-yellow-50" />
      </div>

      {/* Today's appointments */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Citas de hoy</h2>
          <button className="text-sm text-primary-600 hover:underline" onClick={() => navigate('/citas')}>
            Ver todas →
          </button>
        </div>

        {todayApts.length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">No hay citas programadas para hoy</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Hora</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Paciente</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Médica</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Tipo</th>
                  <th className="text-left py-2 font-medium text-gray-500">Estado</th>
                </tr>
              </thead>
              <tbody>
                {todayApts.map((apt) => (
                  <tr key={apt.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 pr-4 font-medium">
                      {format(new Date(apt.datetime), 'HH:mm')}
                    </td>
                    <td className="py-3 pr-4">{apt.patient?.full_name}</td>
                    <td className="py-3 pr-4 text-gray-600">{apt.doctor?.full_name}</td>
                    <td className="py-3 pr-4 text-gray-600">
                      {TYPE_LABELS[apt.type] || apt.type}
                    </td>
                    <td className="py-3">
                      <span className={`badge ${STATUS_STYLES[apt.status] || 'bg-gray-100 text-gray-800'}`}>
                        {apt.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
