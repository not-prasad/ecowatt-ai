import { useState, useEffect, useContext } from 'react'
import { FiSettings, FiActivity, FiAlertTriangle, FiCheckCircle, FiBell } from 'react-icons/fi'
import api from '../utils/api'
import AuthContext from '../context/AuthContext'

const TestingSandbox = () => {
  const { setupFCM } = useContext(AuthContext)
  const [notifPermission, setNotifPermission] = useState(Notification.permission)
  const [notifToast, setNotifToast] = useState('')
  const [mode, setMode] = useState('NORMAL')
  const [loading, setLoading] = useState(true)

  // Auto-watch for browser notification permission shifts
  useEffect(() => {
    if (!navigator.permissions) return
    navigator.permissions.query({ name: 'notifications' }).then(status => {
      const onChange = () => {
        setNotifPermission(status.state === 'prompt' ? 'default' : status.state)
        if (status.state === 'granted') setNotifToast('')
      }
      status.addEventListener('change', onChange)
      return () => status.removeEventListener('change', onChange)
    })
  }, [])

  useEffect(() => {
    let isMounted = true

    const initData = async () => {
      try {
        const modeRes = await api.get('/iot/mode')
        if (isMounted) {
          setMode(modeRes.data.activeMode)
        }
      } catch (err) {
        console.error('Failed to load mode data:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    initData()

    return () => {
      isMounted = false
    }
  }, [])

  const handleModeChange = async (newMode) => {
    try {
      const res = await api.post('/iot/mode', { mode: newMode })
      setMode(res.data.activeMode)
      alert(`Simulation Mode successfully set to ${newMode}`)
    } catch (err) {
      console.error('Mode change failed:', err)
      alert('Failed to change mode')
    }
  }

  const handleEnableAlerts = async () => {
    if (Notification.permission === 'denied') {
      setNotifToast(
        'Notifications are blocked. Click the 🔒 lock icon in the address bar → Site permissions → Notifications → Allow, then reload.'
      )
      return
    }
    setNotifToast('')
    await setupFCM()
    setNotifPermission(Notification.permission)
  }

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin h-10 w-10 border-4 border-primary-500 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <FiSettings className="text-slate-600" /> Demo Sandbox Environment
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Secret developer control room for triggering ML anomaly tests and simulating grid conditions.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
        <div className="space-y-4 mb-8">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
              Simulation Scenario Controller
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-800">
            Current Grid State:{' '}
            <span className={mode !== 'NORMAL' ? 'text-rose-600 font-black' : 'text-emerald-600'}>
              {mode === 'NORMAL' ? '🟢 Standard Operation' : mode === 'THEFT' ? '🚨 Suspended Meter Bypass' : '⚠️ Device Overload'}
            </span>
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed font-semibold max-w-3xl">
            Change scenarios below to test dynamic diagnostic responses in the Live Stream dashboard. 
            <strong> Standard</strong> simulates normal usage patterns, 
            <strong> Bypass</strong> triggers bypass leakage warnings by zeroing the main meter draw, and 
            <strong> Overload</strong> simulates device breaker spikes by forcing the Refrigerator to draw 950W.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            onClick={() => handleModeChange('NORMAL')}
            className={`p-6 rounded-2xl border-2 transition-all duration-200 flex flex-col items-start gap-4 ${
              mode === 'NORMAL' 
                ? 'border-emerald-500 bg-emerald-50 shadow-md ring-4 ring-emerald-500/10' 
                : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50'
            }`}
          >
            <FiCheckCircle className={`text-4xl ${mode === 'NORMAL' ? 'text-emerald-600' : 'text-slate-400'}`} />
            <div className="text-left">
              <h3 className={`text-lg font-bold ${mode === 'NORMAL' ? 'text-emerald-800' : 'text-slate-700'}`}>Standard Operation</h3>
              <p className="text-xs text-slate-500 mt-1 font-semibold">Resets all devices to normal healthy wattage limits.</p>
            </div>
          </button>

          <button
            onClick={() => handleModeChange('THEFT')}
            className={`p-6 rounded-2xl border-2 transition-all duration-200 flex flex-col items-start gap-4 ${
              mode === 'THEFT' 
                ? 'border-rose-500 bg-rose-50 shadow-md ring-4 ring-rose-500/10' 
                : 'border-slate-200 bg-white hover:border-rose-300 hover:bg-rose-50'
            }`}
          >
            <FiActivity className={`text-4xl ${mode === 'THEFT' ? 'text-rose-600' : 'text-slate-400'}`} />
            <div className="text-left">
              <h3 className={`text-lg font-bold ${mode === 'THEFT' ? 'text-rose-800' : 'text-slate-700'}`}>Simulate Bypass (Theft)</h3>
              <p className="text-xs text-slate-500 mt-1 font-semibold">Bypass smart meter to simulate illegal energy theft.</p>
            </div>
          </button>

          <button
            onClick={() => handleModeChange('OVERLOAD')}
            className={`p-6 rounded-2xl border-2 transition-all duration-200 flex flex-col items-start gap-4 ${
              mode === 'OVERLOAD' 
                ? 'border-amber-500 bg-amber-50 shadow-md ring-4 ring-amber-500/10' 
                : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50'
            }`}
          >
            <FiAlertTriangle className={`text-4xl ${mode === 'OVERLOAD' ? 'text-amber-600' : 'text-slate-400'}`} />
            <div className="text-left">
              <h3 className={`text-lg font-bold ${mode === 'OVERLOAD' ? 'text-amber-800' : 'text-slate-700'}`}>Simulate Overload</h3>
              <p className="text-xs text-slate-500 mt-1 font-semibold">Spike refrigerator wattage to trigger overload alerts.</p>
            </div>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
        <div className="space-y-4 mb-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
              Notification System Status & Testing
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <FiBell className="text-amber-500 animate-bounce" /> Browser Alerts Integrator
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed font-semibold max-w-3xl">
            Authorize and sync this system's real-time Web Push notification service. Enabling browser permissions guarantees you receive push-notify alerts for grid bypasses or overloading anomalies.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <button
            onClick={handleEnableAlerts}
            className={`inline-flex items-center px-5 py-3 border rounded-xl text-sm font-bold transition shadow-sm ${
              notifPermission === 'granted'
                ? 'border-green-400 text-green-700 bg-green-50 hover:bg-green-100'
                : notifPermission === 'denied'
                ? 'border-red-300 text-red-600 bg-red-50 hover:bg-red-100'
                : 'border-amber-300 text-amber-700 bg-amber-50 hover:bg-amber-100'
            }`}
          >
            <FiBell className="mr-2 text-lg" />
            {notifPermission === 'granted' ? 'Alerts Connected & Active' : notifPermission === 'denied' ? 'Unblock Alerts' : 'Enable Browser Alerts'}
          </button>

          <div className="text-xs font-semibold text-slate-500">
            Permission State: <code className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-700 font-mono">{notifPermission}</code>
          </div>
        </div>

        {notifToast && (
          <div className="mt-4 bg-red-700 text-white text-sm rounded-xl shadow-xl px-5 py-4 flex items-start gap-3 max-w-xl">
            <FiBell className="mt-0.5 shrink-0 text-lg" />
            <span className="flex-1">{notifToast}</span>
            <button onClick={() => setNotifToast('')} className="ml-2 text-white hover:text-red-200 font-bold text-lg leading-none">×</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default TestingSandbox
