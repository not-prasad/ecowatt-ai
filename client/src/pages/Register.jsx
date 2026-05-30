import { useState, useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthContext from '../context/AuthContext'
import api from '../utils/api'
import { FiMapPin, FiLoader, FiCheck, FiAlertCircle } from 'react-icons/fi'

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    tariffRate: '8.00'
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [detectStatus, setDetectStatus] = useState('') // 'success', 'error', ''
  const { register } = useContext(AuthContext)
  const navigate = useNavigate()

  const detectLocation = async () => {
    setDetecting(true)
    setDetectStatus('')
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
    } catch (err) {
      console.error(err)
      setDetectStatus('error')
    } finally {
      setDetecting(false)
    }
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    const parsedTariff = parseFloat(formData.tariffRate)
    if (isNaN(parsedTariff) || parsedTariff <= 0) {
      setError('Please provide a valid, positive tariff rate.')
      return
    }

    setLoading(true)

    const result = await register({
      ...formData,
      tariffRate: parsedTariff
    })

    if (result.success) {
      navigate('/dashboard')
    } else {
      setError(result.message)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Create your account
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Your name"
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Email address"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Password (min 6 characters)"
                value={formData.password}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Phone Number (10 digits)
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                pattern="[0-9]{10}"
                maxLength={10}
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="e.g. 9876543210"
                value={formData.phone}
                onChange={handleChange}
              />
              <p className="mt-1 text-xs text-gray-500">Used for important alerts and notifications.</p>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                  Address (Optional)
                </label>
                <button
                  type="button"
                  onClick={detectLocation}
                  disabled={detecting}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-600 hover:text-primary-700 disabled:opacity-50 transition"
                  title="Automatically detect your location and tariff rate"
                >
                  {detecting ? (
                    <>
                      <FiLoader className="animate-spin text-[11px]" />
                      Detecting...
                    </>
                  ) : (
                    <>
                      <FiMapPin className="text-[11px]" />
                      Auto-detect Tariff
                    </>
                  )}
                </button>
              </div>
              <input
                id="address"
                name="address"
                type="text"
                className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="City, State (e.g. Mumbai, Maharashtra)"
                value={formData.address}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="tariffRate" className="block text-sm font-medium text-gray-700">
                Tariff Rate (₹/kWh)
              </label>
              <input
                id="tariffRate"
                name="tariffRate"
                type="number"
                step="0.01"
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="8.00"
                value={formData.tariffRate}
                onChange={handleChange}
              />
              
              {/* Detection Feedback Messages */}
              {detectStatus === 'success' && (
                <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-green-600 bg-green-50 px-2.5 py-1.5 rounded-md border border-green-150">
                  <FiCheck className="text-xs" />
                  <span>Tariff rate successfully auto-filled for your location!</span>
                </div>
              )}
              {detectStatus === 'error' && (
                <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2.5 py-1.5 rounded-md border border-rose-150">
                  <FiAlertCircle className="text-xs" />
                  <span>Auto-detect failed. Please input your tariff manually.</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Register'}
            </button>
          </div>

          <div className="text-center">
            <Link
              to="/login"
              className="font-medium text-primary-600 hover:text-primary-500"
            >
              Already have an account? Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Register

