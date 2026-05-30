import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useContext } from 'react'
import AuthContext from '../context/AuthContext'
import { 
  FiHome, 
  FiTrendingUp, 
  FiClock, 
  FiDollarSign, 
  FiUser, 
  FiCpu,
  FiMessageSquare,
  FiSettings,
  FiLogOut
} from 'react-icons/fi'

const Navbar = () => {
  const { user, logout } = useContext(AuthContext)
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (!user || location.pathname === '/login' || location.pathname === '/register') {
    return null
  }

  const linkClass = ({ isActive }) => 
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition duration-200 ${
      isActive 
        ? 'bg-primary-50 text-primary-700 shadow-xs border border-primary-100/50' 
        : 'text-slate-600 hover:text-primary-600 hover:bg-slate-50'
    }`

  return (
    <nav className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-100 shadow-xs">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20">
          <div className="flex items-center gap-6">
            <div className="flex-shrink-0 flex items-center cursor-pointer" onClick={() => navigate('/dashboard')}>
              <span className="text-xl font-black bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent tracking-tight">
                ⚡ EcoWatt AI
              </span>
            </div>
            <div className="hidden xl:flex items-center gap-1">
              <NavLink to="/dashboard" className={linkClass}>
                <FiHome /> Dashboard
              </NavLink>
              <NavLink to="/iot-dashboard" className={linkClass}>
                <FiCpu /> Live Stream
              </NavLink>
              <NavLink to="/predictions" className={linkClass}>
                <FiTrendingUp /> Smart Planner
              </NavLink>
              <NavLink to="/history" className={linkClass}>
                <FiClock /> History
              </NavLink>
              <NavLink to="/savings" className={linkClass}>
                <FiDollarSign /> Savings
              </NavLink>
              <NavLink to="/advisor" className={linkClass}>
                <FiMessageSquare /> Smart Advisor
              </NavLink>
              <NavLink to="/profile" className={linkClass}>
                <FiUser /> Profile
              </NavLink>
              <NavLink to="/testing-sandbox" className={linkClass}>
                <FiSettings /> Test Hub
              </NavLink>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-slate-50 pl-3 pr-1 py-1 rounded-xl border border-slate-100">
              <div className="flex flex-col items-end">
                <span className="text-[11px] font-black text-slate-800 leading-tight">{user.name}</span>
                <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider">{user.role || 'Consumer'}</span>
              </div>
              <div className="h-7 w-7 rounded-lg bg-primary-100 text-primary-750 flex items-center justify-center font-black text-xs shadow-xs">
                {user.name.charAt(0).toUpperCase()}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 text-xs font-bold rounded-xl text-slate-700 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition duration-150 shadow-xs"
            >
              <FiLogOut /> Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
