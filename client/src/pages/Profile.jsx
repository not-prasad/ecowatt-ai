import { useState, useEffect, useContext } from 'react'
import api from '../utils/api'
import AuthContext from '../context/AuthContext'
import { FiUser, FiMail, FiMapPin, FiCpu, FiDollarSign, FiZap, FiCopy, FiCheck, FiLoader, FiAlertCircle, FiPhone } from 'react-icons/fi'

const Profile = () => {
  const { user, fetchUser } = useContext(AuthContext)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    tariffRate: '',
    averageMonthlyConsumption: ''
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [detectStatus, setDetectStatus] = useState('') // 'success', 'error', ''

  const detectLocation = async () => {
    setDetecting(true)
    setDetectStatus('')
    setMessage('')
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords
            try {
              const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`)
              const geoData = await geoRes.json()
              const addr = geoData.address || {}
              const city = addr.city || addr.town || addr.suburb || addr.village || ''
              const state = addr.state || ''
              const country = addr.country || ''
              await fetchTariff(city, state, country)
            } catch (err) {
              await detectViaIP()
            }
          },
          async (err) => {
            await detectViaIP()
          },
          { timeout: 6000 }
        )
      } else {
        await detectViaIP()
      }
    } catch (err) {
      console.error(err)
      setDetectStatus('error')
      setDetecting(false)
    }
  }

  const detectViaIP = async () => {
    try {
      const ipRes = await fetch('https://ipapi.co/json/')
      const ipData = await ipRes.json()
      if (ipData.city && ipData.region) {
        await fetchTariff(ipData.city, ipData.region, ipData.country_name)
      } else {
        throw new Error('IP info missing')
      }
    } catch (err) {
      console.error(err)
      setDetectStatus('error')
      setDetecting(false)
    }
  }

  const fetchTariff = async (city, state, country) => {
    try {
      const res = await api.post('/auth/tariff-lookup', { city, state, country })
      const { tariffRate } = res.data
      setFormData(prev => ({
        ...prev,
        address: `${city ? city + ', ' : ''}${state}`,
        tariffRate: tariffRate.toString()
      }))
      setDetectStatus('success')
      setMessage('success:Tariff rate successfully auto-filled for your location!')
    } catch (err) {
      console.error(err)
      setDetectStatus('error')
      setMessage('error:Auto-detect failed. Please input your tariff manually.')
    } finally {
      setDetecting(false)
    }
  }

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        tariffRate: user.tariffRate?.toString() || '0.12',
        averageMonthlyConsumption: user.averageMonthlyConsumption?.toString() || '0'
      })
    }
  }, [user])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    
    const parsedTariff = parseFloat(formData.tariffRate)
    const parsedCons = parseFloat(formData.averageMonthlyConsumption)
    
    if (isNaN(parsedTariff) || parsedTariff <= 0) {
      setMessage('error:Please provide a valid, positive tariff rate.')
      return
    }
    
    if (isNaN(parsedCons) || parsedCons < 0) {
      setMessage('error:Average consumption cannot be negative or invalid.')
      return
    }

    setLoading(true)
    try {
      await api.put('/auth/profile', {
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        tariffRate: parsedTariff,
        averageMonthlyConsumption: parsedCons
      })
      setMessage('success:Profile updated successfully!')
      fetchUser()
    } catch (error) {
      setMessage(`error:${error.response?.data?.message || 'Update failed'}`)
    } finally {
      setLoading(false)
    }
  }

  const handleCopyKey = () => {
    navigator.clipboard.writeText(user?._id || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Calculate live estimation client-side
  const baselineCost = (parseFloat(formData.tariffRate || 0) * parseFloat(formData.averageMonthlyConsumption || 0)).toFixed(2)

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Header Title */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Profile & Device Config</h1>
        <p className="text-sm text-slate-500 mt-1">Manage user account credentials and physical IoT smart meter linkages.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Profile Card & IoT Credentials */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* User Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col items-center text-center hover-lift">
            <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-primary-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-black shadow-md">
              {user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'U'}
            </div>
            <h2 className="mt-4 font-black text-slate-950 text-lg leading-tight">{user?.name}</h2>
            <p className="text-xs text-slate-400 font-semibold mt-1 capitalize">{user?.role || 'Grid Consumer'}</p>
            <span className="mt-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-50 text-green-700">
              ● Online Smart Meter
            </span>
          </div>

          {/* IoT Integration Box */}
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-sm hover-lift">
            <div className="flex items-center gap-2 text-primary-400">
              <FiCpu className="text-xl" />
              <h3 className="font-bold text-sm">Smart Meter Key</h3>
            </div>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Use this unique User ID/Key inside your physical ESP32 Smart Meter firmware to link telemetry logs to this profile.
            </p>
            <div className="mt-4 flex items-center bg-slate-800/80 border border-white/10 rounded-xl p-2.5 justify-between">
              <code className="text-xs text-primary-300 select-all truncate font-semibold block mr-2">
                {user?._id || 'N/A'}
              </code>
              <button 
                onClick={handleCopyKey}
                className="p-1.5 hover:bg-white/10 rounded-lg transition text-slate-350 hover:text-white"
                title="Copy Key to Clipboard"
              >
                {copied ? <FiCheck className="text-green-400" /> : <FiCopy />}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Settings & Live Calculator Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 md:p-8">
            
            {message && (
              <div className={`p-4 rounded-xl text-xs font-bold mb-6 ${
                message.startsWith('success:') 
                  ? 'bg-green-50 border border-green-200 text-green-800' 
                  : 'bg-rose-50 border border-rose-200 text-rose-800'
              }`}>
                {message.startsWith('success:') ? message.replace('success:', '✅ ') : message.replace('error:', '⚠️ ')}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Account Details Block */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-850 border-b border-slate-100 pb-2">Consumer Account Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Consumer Name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <FiUser />
                      </div>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Billing Email (Disabled)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-350">
                        <FiMail />
                      </div>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        disabled
                        className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-400 text-sm font-semibold cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Phone Number</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <FiPhone />
                      </div>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        pattern="[0-9]{10}"
                        maxLength={10}
                        className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                        placeholder="e.g. 9876543210"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 font-semibold">Used for alerts & notifications.</p>
                  </div>
                </div>

                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider">Service Node Address / Mobile</label>
                  <button
                    type="button"
                    onClick={detectLocation}
                    disabled={detecting}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary-600 hover:text-primary-700 disabled:opacity-50 transition"
                    title="Automatically detect your location and tariff rate"
                  >
                    {detecting ? (
                      <>
                        <FiLoader className="animate-spin text-[10px] mr-1" />
                        Detecting...
                      </>
                    ) : (
                      <>
                        <FiMapPin className="text-[10px] mr-1" />
                        Auto-detect Location
                      </>
                    )}
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <FiMapPin />
                  </div>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                    placeholder="Enter mobile or service address"
                  />
                </div>
              </div>

              {/* Utility Pricing Block */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-850 border-b border-slate-100 pb-2">Utility Parameters</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Tariff Rate (₹/kWh)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <FiDollarSign />
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        name="tariffRate"
                        value={formData.tariffRate}
                        onChange={handleChange}
                        className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                        required
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 font-semibold">Your electricity billing cost per unit.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Avg Consumption (kWh)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <FiZap />
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        name="averageMonthlyConsumption"
                        value={formData.averageMonthlyConsumption}
                        onChange={handleChange}
                        className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                        required
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 font-semibold">Typical monthly electrical load.</p>
                  </div>
                </div>

                {/* Calculator Widget card */}
                <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4 mt-2 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider bg-slate-200 text-slate-650 px-2 py-0.5 rounded-md">
                      Baseline Estimate
                    </span>
                    <p className="text-xs text-slate-450 mt-1">Estimated baseline cost with current parameters:</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-black text-slate-900">
                      ₹{baselineCost}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold block">/ month</span>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold transition shadow-sm disabled:opacity-50"
                >
                  {loading ? 'Saving Changes...' : 'Save Settings'}
                </button>
              </div>

            </form>
          </div>
        </div>

      </div>
    </div>
  )
}

export default Profile
