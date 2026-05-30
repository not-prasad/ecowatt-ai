import { useState, useEffect, useContext } from 'react'
import api from '../utils/api'
import { FiCalendar, FiZap, FiDollarSign, FiFileText, FiTrendingUp, FiActivity } from 'react-icons/fi'
import ApplianceSelector from '../components/ApplianceSelector'
import BillUpload from '../components/BillUpload'
import PredictionVisualizations from '../components/PredictionVisualizations'
import BillDownload from '../components/BillDownload'
import AuthContext from '../context/AuthContext'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title as ChartTitle,
  Tooltip,
  Legend
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ChartTitle,
  Tooltip,
  Legend
)

const Predictions = () => {
  const { user } = useContext(AuthContext)
  const [activeTab, setActiveTab] = useState('monthly')
  const [historicalStats, setHistoricalStats] = useState(null)
  
  // Forecast states
  const [forecastData, setForecastData] = useState(null)
  const [forecastLoading, setForecastLoading] = useState(false)

  const [monthlyForm, setMonthlyForm] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    expectedConsumption: '',
    weatherForecast: {
      averageTemperature: '',
      averageHumidity: ''
    }
  })
  const [eventForm, setEventForm] = useState({
    eventName: '',
    eventDuration: '',
    appliances: []
  })
  const [selectedAppliances, setSelectedAppliances] = useState([])
  const [billData, setBillData] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('')
  const [customAppForm, setCustomAppForm] = useState({
    name: '',
    powerRating: '',
    quantity: 1,
    usageHours: ''
  })

  useEffect(() => {
    setResult(null)
    setError('')
    setBillData(null)
  }, [activeTab])

  const eventTemplates = {
    marriage: {
      eventName: 'Grand Marriage Ceremony & Reception',
      eventDuration: 12,
      appliances: [
        { name: 'Venue AC System (10 Ton)', powerRating: 12000, quantity: 1, usageHours: 12 },
        { name: 'DJ Sound System & Stage PA', powerRating: 2500, quantity: 1, usageHours: 10 },
        { name: 'Halogen Venue Lighting & Spotlights', powerRating: 3000, quantity: 1, usageHours: 12 },
        { name: 'Buffet Catering Heaters (Induction)', powerRating: 3500, quantity: 2, usageHours: 6 },
        { name: 'Heavy Fog & Laser Stage Machine', powerRating: 1500, quantity: 1, usageHours: 4 }
      ]
    },
    birthday: {
      eventName: 'Birthday Celebration Party',
      eventDuration: 4,
      appliances: [
        { name: 'Stereo PA Audio System', powerRating: 800, quantity: 1, usageHours: 4 },
        { name: 'Fairy/LED Decorative Lighting', powerRating: 150, quantity: 6, usageHours: 4 },
        { name: 'Air Conditioner (2 Ton)', powerRating: 2200, quantity: 2, usageHours: 4 },
        { name: 'High-Power Microwave & Oven', powerRating: 1500, quantity: 1, usageHours: 1 }
      ]
    },
    conference: {
      eventName: 'Corporate Conference & Seminar',
      eventDuration: 8,
      appliances: [
        { name: 'Dual Stage Projectors & Monitors', powerRating: 1000, quantity: 2, usageHours: 8 },
        { name: 'Venue HVAC AC Units (5 Ton)', powerRating: 6000, quantity: 2, usageHours: 8 },
        { name: 'Industrial Coffee & Water Dispensers', powerRating: 1500, quantity: 2, usageHours: 8 },
        { name: 'Hall Lighting Grid', powerRating: 2000, quantity: 1, usageHours: 8 }
      ]
    }
  }

  const handleTemplateSelect = (templateKey) => {
    setSelectedTemplate(templateKey)
    if (!templateKey) {
      setEventForm({ eventName: '', eventDuration: '', appliances: [] })
      setSelectedAppliances([])
      return
    }
    
    const template = eventTemplates[templateKey]
    if (template) {
      setEventForm({
        eventName: template.eventName,
        eventDuration: template.eventDuration,
        appliances: template.appliances
      })
      
      // Auto-populate for preset tab
      setSelectedAppliances(template.appliances.map((app, idx) => ({
        id: `template_${templateKey}_${idx}`,
        name: app.name,
        powerRating: app.powerRating,
        quantity: app.quantity,
        usageHours: app.usageHours
      })))
    }
  }

  const handleMonthlySubmit = async (e) => {
    e.preventDefault()
    
    if (!monthlyForm.expectedConsumption || parseFloat(monthlyForm.expectedConsumption) <= 0) {
      setError('Please enter a valid expected consumption (kWh)')
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await api.post('/predictions/monthly', monthlyForm)
      setResult(response.data.data)
      
      try {
        const statsResponse = await api.get('/history/stats')
        setHistoricalStats(statsResponse.data.data)
      } catch (err) {
        console.error('Failed to fetch historical stats:', err)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  const handleEventSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    const duration = parseFloat(eventForm.eventDuration)
    if (isNaN(duration) || duration <= 0) {
      setError('Please provide a valid, positive event duration (hours).')
      return
    }

    setLoading(true)
    try {
      const appliances = selectedAppliances.length > 0 
        ? selectedAppliances.map(app => ({
            name: app.name,
            powerRating: parseFloat(app.powerRating),
            quantity: parseInt(app.quantity) || 1,
            usageHours: parseFloat(app.usageHours)
          }))
        : eventForm.appliances
            .filter(app => app.name && app.powerRating && app.usageHours)
            .map(app => ({
              name: app.name,
              powerRating: parseFloat(app.powerRating),
              quantity: parseInt(app.quantity) || 1,
              usageHours: parseFloat(app.usageHours)
            }))

      if (appliances.length === 0) {
        setError('Please select or add at least one valid appliance with power rating and usage hours.')
        setLoading(false)
        return
      }

      // Check for invalid numbers inside the mapped appliances
      const hasInvalidAppliance = appliances.some(
        app => isNaN(app.powerRating) || app.powerRating <= 0 || isNaN(app.usageHours) || app.usageHours <= 0
      )

      if (hasInvalidAppliance) {
        setError('One or more appliances have invalid power ratings or usage hours.')
        setLoading(false)
        return
      }

      const response = await api.post('/predictions/event', {
        eventName: eventForm.eventName || 'Custom Event',
        eventDuration: duration,
        appliances
      })
      setResult(response.data.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  const handleBillUpload = async (uploadedData) => {
    if (!uploadedData) return
    
    setLoading(true)
    setError('')
    setBillData(uploadedData)
    
    try {
      await api.post('/history', {
        month: uploadedData.month,
        year: uploadedData.year,
        consumption: uploadedData.consumption,
        billAmount: uploadedData.billAmount
      })

      const nextMonth = uploadedData.month === 12 ? 1 : uploadedData.month + 1
      const nextYear = uploadedData.month === 12 ? uploadedData.year + 1 : uploadedData.year
      
      const response = await api.post('/predictions/monthly', {
        month: nextMonth,
        year: nextYear,
        expectedConsumption: uploadedData.consumption * 1.1
      })
      setResult(response.data.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  const fetchForecast = async () => {
    setForecastLoading(true)
    try {
      const response = await api.get('/predictions/forecast')
      setForecastData(response.data.data)
    } catch (err) {
      console.error('Failed to fetch ML grid forecast:', err)
    } finally {
      setForecastLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'forecast') {
      fetchForecast()
    }
  }, [activeTab])

  const addCustomAppliance = (e) => {
    e.preventDefault()
    if (!customAppForm.name || !customAppForm.powerRating || !customAppForm.usageHours) {
      setError('Please fill in all fields for the custom appliance.')
      return
    }
    const parsedPower = parseFloat(customAppForm.powerRating)
    const parsedHours = parseFloat(customAppForm.usageHours)
    const parsedQty = parseInt(customAppForm.quantity) || 1
    if (isNaN(parsedPower) || parsedPower <= 0 || isNaN(parsedHours) || parsedHours <= 0) {
      setError('Power and usage hours must be positive numbers.')
      return
    }
    const newItem = {
      id: `custom_${Date.now()}`,
      name: customAppForm.name,
      powerRating: parsedPower,
      quantity: parsedQty,
      usageHours: parsedHours
    }
    setSelectedAppliances([...selectedAppliances, newItem])
    setCustomAppForm({ name: '', powerRating: '', quantity: 1, usageHours: '' })
    setError('')
  }

  const buildForecastChartData = () => {
    if (!forecastData) return null

    const history = forecastData.history || []
    const forecast = forecastData.forecast || []

    const labels = [
      ...history.map((_, i) => `-${history.length - i}h`),
      'Now',
      ...forecast.map((_, i) => `+${i + 1}h`)
    ]

    const historyPoints = [...history, history[history.length - 1], ...Array(forecast.length).fill(null)]
    const forecastPoints = [
      ...Array(history.length).fill(null),
      history[history.length - 1],
      ...forecast
    ]

    return {
      labels,
      datasets: [
        {
          label: 'Historical Load (W)',
          data: historyPoints,
          borderColor: 'rgb(34, 197, 94)',
          backgroundColor: 'rgba(34, 197, 94, 0.05)',
          tension: 0.3,
          fill: true,
          borderWidth: 2.5
        },
        {
          label: 'ML Projected Load (W)',
          data: forecastPoints,
          borderColor: 'rgb(99, 102, 241)',
          backgroundColor: 'rgba(99, 102, 241, 0.05)',
          borderDash: [6, 4],
          tension: 0.3,
          fill: true,
          borderWidth: 2.5,
          pointRadius: 2
        }
      ]
    }
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' }
    },
    scales: {
      y: {
        beginAtZero: true,
        title: { display: true, text: 'Active Power (Watts)' }
      }
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Smart Bill & Load Planner</h1>
        <p className="text-sm text-slate-500 mt-1">Plan event budgets, predict future monthly costs, and check tomorrow's projected power demand.</p>
      </div>

      {/* Tabs */}
      <div className="mb-8 border-b border-slate-200">
        <nav className="-mb-px flex space-x-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('monthly')}
            className={`pb-4 px-1 border-b-2 font-bold text-sm whitespace-nowrap flex items-center gap-1.5 transition ${
              activeTab === 'monthly'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-slate-450 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <FiCalendar /> Monthly Bill Planner
          </button>
          
          <button
            onClick={() => setActiveTab('forecast')}
            className={`pb-4 px-1 border-b-2 font-bold text-sm whitespace-nowrap flex items-center gap-1.5 transition ${
              activeTab === 'forecast'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-slate-450 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <FiActivity /> Tomorrow's Usage
          </button>

          <button
            onClick={() => setActiveTab('event')}
            className={`pb-4 px-1 border-b-2 font-bold text-sm whitespace-nowrap flex items-center gap-1.5 transition ${
              activeTab === 'event'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-slate-450 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <FiZap /> Event Budget Calculator
          </button>

          <button
            onClick={() => setActiveTab('upload')}
            className={`pb-4 px-1 border-b-2 font-bold text-sm whitespace-nowrap flex items-center gap-1.5 transition ${
              activeTab === 'upload'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-slate-450 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <FiFileText /> Upload Bill
          </button>
        </nav>
      </div>

      {activeTab === 'forecast' ? (
        /* Full width 24h Forecasting Visualizer */
        <div className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 shadow-sm hover-lift">
          <div className="flex flex-col md:flex-row justify-between md:items-center border-b border-slate-100 pb-4 mb-6 gap-2">
            <div>
              <h2 className="text-xl font-black text-slate-900">Tomorrow's Power Projection</h2>
              <p className="text-xs text-slate-400 font-semibold mt-1">
                AI-driven outlook of your next 24 hours based on recent energy patterns.
              </p>
            </div>
            {forecastData && (
              <div className="flex gap-4 text-xs font-bold text-slate-600">
                <div className="bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2">
                  <span className="text-slate-400 block text-[9px] uppercase tracking-wider">AI Calculation Profile</span>
                  <span className="text-primary-600 capitalize mt-0.5 block">{forecastData.modelUsed.replace(/_/g, ' ')}</span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2">
                  <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Accuracy Score</span>
                  <span className="text-green-600 mt-0.5 block">{forecastData.confidence}% Accuracy</span>
                </div>
              </div>
            )}
          </div>

          <div className="h-96 relative">
            {forecastLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
              </div>
            ) : forecastData ? (
              <Line data={buildForecastChartData()} options={chartOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-slate-450">
                No forecasting values available. Make sure the Smart Meter simulator is running to capture active load data.
              </div>
            )}
          </div>
          
          <div className="bg-indigo-50/50 border border-indigo-100/50 rounded-xl p-4 mt-6 text-xs text-indigo-950 leading-relaxed">
            💡 **About Smart Projections**: This projection estimates your power demand trends over the next 24 hours based on past consumption habits. By identifying when usage is lowest or highest, you can run high-energy appliances during off-peak windows to keep costs low.
          </div>
        </div>
      ) : (
        /* Regular forms and results view */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Form container */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 shadow-sm">
            {activeTab === 'monthly' ? (
              <form onSubmit={handleMonthlySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Month</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={monthlyForm.month}
                    onChange={(e) => setMonthlyForm({ ...monthlyForm, month: parseInt(e.target.value) })}
                    className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Year</label>
                  <input
                    type="number"
                    value={monthlyForm.year}
                    onChange={(e) => setMonthlyForm({ ...monthlyForm, year: parseInt(e.target.value) })}
                    className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Expected Consumption (kWh)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={monthlyForm.expectedConsumption}
                    onChange={(e) => setMonthlyForm({ ...monthlyForm, expectedConsumption: e.target.value })}
                    className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                    placeholder="Enter expected consumption"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Avg Temperature (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={monthlyForm.weatherForecast.averageTemperature}
                    onChange={(e) => setMonthlyForm({
                      ...monthlyForm,
                      weatherForecast: { ...monthlyForm.weatherForecast, averageTemperature: e.target.value }
                    })}
                    className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                    placeholder="Enter weather temperature"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 px-4 rounded-xl text-xs font-bold transition shadow-sm disabled:opacity-50 mt-4"
                >
                  {loading ? 'Predicting...' : 'Predict Monthly Bill'}
                </button>
              </form>
            ) : activeTab === 'upload' ? (
              <BillUpload onPrediction={handleBillUpload} />
            ) : (
              <form onSubmit={handleEventSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Quick-Start Event Template</label>
                  <select
                    value={selectedTemplate}
                    onChange={(e) => handleTemplateSelect(e.target.value)}
                    className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold bg-white"
                  >
                    <option value="">-- Custom (Select Individual Presets Below) --</option>
                    <option value="marriage">💍 Grand Marriage Ceremony & Reception</option>
                    <option value="birthday">🎂 Birthday Celebration Party</option>
                    <option value="conference">🏢 Corporate Conference & Seminar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Event Name</label>
                  <input
                    type="text"
                    value={eventForm.eventName}
                    onChange={(e) => setEventForm({ ...eventForm, eventName: e.target.value })}
                    className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Event Duration (hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={eventForm.eventDuration}
                    onChange={(e) => setEventForm({ ...eventForm, eventDuration: e.target.value })}
                    className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold"
                    required
                  />
                </div>
                <ApplianceSelector 
                  onSelect={setSelectedAppliances}
                  selectedAppliances={selectedAppliances}
                />
                
                {/* Unified Custom Appliance Section */}
                <div className="mt-6 border-t border-slate-100 pt-6">
                  <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3">Add Custom Appliance (Not in List)</h3>
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <input
                      type="text"
                      placeholder="Appliance name"
                      value={customAppForm.name}
                      onChange={(e) => setCustomAppForm({ ...customAppForm, name: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-primary-500"
                    />
                    <input
                      type="number"
                      placeholder="Power (Watts)"
                      value={customAppForm.powerRating}
                      onChange={(e) => setCustomAppForm({ ...customAppForm, powerRating: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-primary-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      placeholder="Quantity"
                      value={customAppForm.quantity}
                      onChange={(e) => setCustomAppForm({ ...customAppForm, quantity: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-primary-500"
                    />
                    <input
                      type="number"
                      placeholder="Usage hours"
                      value={customAppForm.usageHours}
                      onChange={(e) => setCustomAppForm({ ...customAppForm, usageHours: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-primary-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addCustomAppliance}
                    className="mt-3 text-xs font-bold text-primary-600 bg-primary-50 border border-primary-100 hover:bg-primary-100 px-4 py-2 rounded-xl transition"
                  >
                    + Add Custom Appliance
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading || selectedAppliances.length === 0}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 px-4 rounded-xl text-xs font-bold transition shadow-sm disabled:opacity-50 mt-6"
                >
                  {loading ? 'Calculating...' : 'Estimate Event Budget'}
                </button>
              </form>
            )}

            {error && (
              <div className="mt-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold px-4 py-3 rounded-xl">
                ⚠️ {error}
              </div>
            )}
          </div>

          {/* Results container */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-6">Projected Estimates</h2>
            {result ? (
              <div className="space-y-4">
                <div className="p-5 bg-primary-50/50 border border-primary-100/50 rounded-2xl">
                  <div className="flex items-center mb-1 text-slate-500">
                    <FiDollarSign className="text-primary-600 text-xl mr-1.5" />
                    <span className="text-xs font-bold uppercase tracking-wider">Projected Energy Cost</span>
                  </div>
                  <p className="text-3xl font-black text-primary-600">
                    ₹{(result.prediction?.predictedAmount || result.predictedAmount || 0).toFixed(2)}
                  </p>
                </div>
                
                {(result.prediction?.predictedConsumption || result.predictedConsumption) && (
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Estimated Power Consumption</p>
                    <p className="text-xl font-extrabold text-slate-800 mt-0.5">
                      {(result.prediction?.predictedConsumption || result.predictedConsumption).toFixed(1)} kWh
                    </p>
                  </div>
                )}
                
                {(result.prediction?.confidence || result.confidence) && (
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Calculation Reliability</p>
                    <p className="text-sm font-extrabold text-slate-800 mt-1 flex items-center gap-1.5">
                      {(result.prediction?.confidence || result.confidence) >= 90 ? (
                        <>
                          <span className="h-2.5 w-2.5 rounded-full bg-green-500 inline-block animate-pulse"></span>
                          <span>Highly Reliable ({(result.prediction?.confidence || result.confidence).toFixed(0)}% accuracy)</span>
                        </>
                      ) : (result.prediction?.confidence || result.confidence) >= 80 ? (
                        <>
                          <span className="h-2.5 w-2.5 rounded-full bg-blue-500 inline-block"></span>
                          <span>High Confidence ({(result.prediction?.confidence || result.confidence).toFixed(0)}% accuracy)</span>
                        </>
                      ) : (
                        <>
                          <span className="h-2.5 w-2.5 rounded-full bg-amber-500 inline-block"></span>
                          <span>Moderate Confidence ({(result.prediction?.confidence || result.confidence).toFixed(0)}% accuracy)</span>
                        </>
                      )}
                    </p>
                  </div>
                )}
                
                <div className="p-4 bg-emerald-50/50 border border-emerald-100/50 rounded-2xl">
                  <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Carbon Footprint (Eco Impact)</p>
                  <p className="text-md font-black text-emerald-800 mt-1">
                    🍃 {((result.prediction?.predictedConsumption || result.predictedConsumption || 0) * 0.82).toFixed(1)} kg CO₂
                  </p>
                  <p className="text-[10px] text-emerald-600 font-semibold mt-1">
                    Equivalent to planting {Math.max(1, Math.round((result.prediction?.predictedConsumption || result.predictedConsumption || 0) * 0.05))} trees.
                  </p>
                </div>

                <div className="p-4 bg-indigo-50/50 border border-indigo-100/50 rounded-2xl">
                  <p className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">Smart Recommendation</p>
                  <p className="text-xs text-indigo-900 leading-relaxed font-semibold mt-1">
                    {(result.prediction?.predictedConsumption || result.predictedConsumption || 0) > 300 ? (
                      "⚠️ Heavy load detected. Consider running ACs and heating loads sequentially rather than simultaneously to avoid peak demand surcharges."
                    ) : (
                      "💡 Scheduling this load during daylight hours (10 AM - 3 PM) can utilize active solar generation to maximize your overall energy self-sufficiency."
                    )}
                  </p>
                </div>
                
                {result.warning && (
                  <div className="p-4 bg-amber-50 border border-amber-250 rounded-2xl">
                    <p className="text-xs text-amber-800 font-semibold">{result.warning}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 text-slate-450 border border-dashed border-slate-200 rounded-2xl text-xs font-semibold">
                Fill out the calculation form on the left to display your smart energy projection.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Visualizations and Download Section */}
      {result && activeTab !== 'forecast' && (
        <div className="mt-8 space-y-6">
          <PredictionVisualizations 
            prediction={result.prediction || result}
            historicalData={historicalStats}
          />
          <BillDownload 
            prediction={result.prediction || result}
            user={user}
          />
        </div>
      )}
    </div>
  )
}

export default Predictions
