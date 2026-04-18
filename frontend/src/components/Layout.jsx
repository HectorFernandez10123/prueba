import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const navItems = [
  { to: '/', label: 'Dashboard', icon: '🏠', end: true },
  { to: '/citas', label: 'Citas', icon: '📅' },
  { to: '/pacientes', label: 'Pacientes', icon: '👩' },
  { to: '/medicos', label: 'Médicos', icon: '👩‍⚕️' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-primary-900 text-white flex flex-col">
        <div className="px-6 py-5 border-b border-primary-800">
          <div className="text-lg font-bold leading-tight">🏥 Consultorio</div>
          <div className="text-xs text-primary-300 mt-0.5">Ginecología y Obstetricia</div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-700 text-white'
                    : 'text-primary-200 hover:bg-primary-800 hover:text-white'
                }`
              }
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-primary-800">
          <div className="text-xs text-primary-300 mb-1">{user?.full_name}</div>
          <div className="text-xs text-primary-400 mb-3 capitalize">{user?.role}</div>
          <button
            onClick={handleLogout}
            className="w-full text-left text-xs text-primary-300 hover:text-white transition-colors"
          >
            Cerrar sesión →
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
