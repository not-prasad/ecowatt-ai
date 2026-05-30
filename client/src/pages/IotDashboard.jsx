import { useState, useEffect, useContext, useRef } from 'react'
import { Line } from 'react-chartjs-2'
import io from 'socket.io-client'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import api from '../utils/api'
import AuthContext from '../context/AuthContext'
import { 
  FiCpu, 
  FiPower, 
  FiAlertTriangle, 
  FiCheckCircle, 
  FiSmartphone, 
  FiActivity, 
  FiZap,
  FiFileText,
  FiBell,
  FiShield,
  FiDollarSign,
  FiTrendingUp,
  FiPlus,
  FiTrash2,
  FiX
} from 'react-icons/fi'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const IotDashboard = () => {
  const { user } = useContext(AuthContext)
  const [activeFilter, setActiveFilter] = useState('1h')

  const [telemetry, setTelemetry] = useState(null)
  const [recentData, setRecentData] = useState([])
  const [alerts, setAlerts] = useState([])
  const [mode, setMode] = useState('NORMAL')
  const [relays, setRelays] = useState([])
  const [loading, setLoading] = useState(true)
  const [relayLoading, setRelayLoading] = useState({})
  const [smsLoading, setSmsLoading] = useState(false)
  const [reportLoading, setReportLoading] = useState(false)
  
  // New Device State
  const [showAddModal, setShowAddModal] = useState(false)
  const [isAddingDevice, setIsAddingDevice] = useState(false)
  const [newDevice, setNewDevice] = useState({ name: '', basePower: '', threshold: '' })

  const socketRef = useRef(null)

  useEffect(() => {
    let isMounted = true

    const initData = async () => {
      try {
        const [recentRes, modeRes, alertsRes] = await Promise.all([
          api.get('/iot/telemetry/recent'),
          api.get('/iot/mode'),
          api.get('/iot/alerts')
        ])

        if (!isMounted) return

        setRecentData(recentRes.data.data)
        if (recentRes.data.data.length > 0) {
          setTelemetry(recentRes.data.data[recentRes.data.data.length - 1])
        }
        setMode(modeRes.data.activeMode)
        setRelays(modeRes.data.relayStates)
        setAlerts(alertsRes.data.data)
      } catch (err) {
        if (isMounted) console.error('Failed to load initial IoT data:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    initData()

    const serverUrl = window.location.hostname === 'localhost' ? 'http://localhost:5000' : '/'
    const socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    })
    socketRef.current = socket

    socket.on('connect', () => {
      if (!isMounted) return
      console.log('🔌 Connected to live IoT Socket server')
      if (user) {
        socket.emit('join-room', user._id)
      }
    })

    socket.on('connect_error', (err) => {
      console.warn('⚡ Socket connection error (will retry):', err.message)
    })

    socket.on('telemetry', (data) => {
      if (!isMounted) return
      setTelemetry(data)
      setRecentData((prev) => {
        const updated = [...prev, data]
        if (updated.length > 30) updated.shift()
        return updated
      })
    })

    socket.on('new-alert', (newAlert) => {
      if (!isMounted) return
      setAlerts((prev) => [newAlert, ...prev])

      if (window.Notification && window.Notification.permission === 'granted') {
        try {
          new window.Notification(newAlert.title, {
            body: newAlert.message,
            icon: '/vite.svg'
          })
        } catch (err) {
          console.warn('Native notification failed:', err)
        }
      }
    })

    socket.on('relay-toggled', ({ name, state }) => {
      if (!isMounted) return
      setRelays(prev => prev.map(r => r.name === name ? { ...r, state } : r))
    })

    socket.on('mode-changed', (newMode) => {
      if (!isMounted) return
      setMode(newMode)
      if (newMode === 'NORMAL') setAlerts([])
    })

    return () => {
      isMounted = false
      socket.disconnect()
      socketRef.current = null
    }
  }, [user])

  const handleToggleRelay = async (name, currentState) => {
    setRelayLoading(prev => ({ ...prev, [name]: true }))
    try {
      const res = await api.post('/iot/relay/toggle', { name, state: !currentState })
      setRelays(res.data.relayStates)
    } catch (err) {
      console.error('Relay toggle failed:', err)
    } finally {
      setRelayLoading(prev => ({ ...prev, [name]: false }))
    }
  }

  const handleModeChange = async (newMode) => {
    try {
      const res = await api.post('/iot/mode', { mode: newMode })
      setMode(res.data.activeMode)
      if (newMode === 'NORMAL') {
        setAlerts([])
      }
    } catch (err) {
      console.error('Mode change failed:', err)
    }
  }

  const handleResolveAlert = async (id) => {
    try {
      await api.post(`/iot/alerts/${id}/resolve`)
      setAlerts(prev => prev.filter(alert => alert._id !== id))
    } catch (err) {
      console.error('Failed to resolve alert:', err)
    }
  }

  const handleAddDevice = async (e) => {
    e.preventDefault();
    if (!newDevice.name || !newDevice.basePower || !newDevice.threshold) {
      alert('Please fill in all device details.')
      return;
    }
    
    const parsedPower = Number(newDevice.basePower)
    const parsedThreshold = Number(newDevice.threshold)
    
    if (isNaN(parsedPower) || parsedPower <= 0 || isNaN(parsedThreshold) || parsedThreshold <= 0) {
      alert('Power and threshold must be valid positive numbers.')
      return;
    }
    
    setIsAddingDevice(true);
    try {
      const res = await api.post('/iot/devices', {
        name: newDevice.name,
        basePower: parsedPower,
        threshold: parsedThreshold
      });
      setRelays(res.data.data);
      setShowAddModal(false);
      setNewDevice({ name: '', basePower: '', threshold: '' });
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add device');
    } finally {
      setIsAddingDevice(false);
    }
  };

  const handleRemoveDevice = async (name) => {
    if (!window.confirm(`Are you sure you want to remove the ${name}?`)) return;
    
    try {
      const res = await api.delete(`/iot/devices/${encodeURIComponent(name)}`);
      setRelays(res.data.data);
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to remove device');
    }
  };

  const handleTestSMS = async () => {
    setSmsLoading(true)
    try {
      await api.post('/iot/test-notification')
      alert('Test push notification successfully triggered! Check your synced devices.')
    } catch (err) {
      alert('Error triggering test alert: ' + err.message)
    } finally {
      setSmsLoading(false)
    }
  }


  const handleDownloadReport = async () => {
    setReportLoading(true)
    try {
      const response = await api.get('/iot/report/download', {
        responseType: 'blob'
      })
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const link = document.createElement('a')
      link.href = window.URL.createObjectURL(blob)
      link.download = `EcoWatt_Energy_Audit_${user?.name.replace(/\s+/g, '_') || 'Customer'}.pdf`
      link.click()
    } catch (err) {
      console.error('Failed to download PDF audit report:', err)
      alert('Error downloading report: ' + err.message)
    } finally {
      setReportLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const chartData = {
    labels: recentData.map((d) => {
      const time = new Date(d.timestamp)
      return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    }),
    datasets: [
      {
        label: 'Live Energy Usage (Watts)',
        data: recentData.map(d => d.activePower),
        borderColor: mode === 'THEFT' ? 'rgb(239, 68, 68)' : 'rgb(99, 102, 241)',
        backgroundColor: mode === 'THEFT' ? 'rgba(239, 68, 68, 0.05)' : 'rgba(99, 102, 241, 0.05)',
        tension: 0.35,
        fill: true,
        pointRadius: 3,
        pointBackgroundColor: mode === 'THEFT' ? 'rgb(239, 68, 68)' : 'rgb(99, 102, 241)',
        borderWidth: 2.5
      }
    ]
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(241, 245, 249, 1)' },
        title: { display: true, text: 'Usage (Watts)', font: { size: 11, weight: 'bold' } }
      },
      x: {
        grid: { display: false }
      }
    }
  }

  // Calculate dynamic metrics for the Energy Summary panel
  const currentDraw = telemetry ? telemetry.activePower : 0
  const estimatedDailyCost = telemetry ? telemetry.cumulativeEnergy * 0.15 : 0
  const highestAppliance = telemetry?.appliances
    ? [...telemetry.appliances].sort((a, b) => b.powerDraw - a.powerDraw)[0]
    : null

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Premium Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-6 gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <FiCpu className="text-primary-600 animate-pulse" /> Live Energy Stream
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 mr-1.5 animate-ping"></span> Live Mode Active
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time power analysis, smart device control, and AI anomalies validation.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleDownloadReport}
            disabled={reportLoading}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-xl text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 transition shadow-sm disabled:opacity-50"
          >
            <FiFileText className="mr-2" />
            {reportLoading ? 'Generating...' : 'Audit Report'}
          </button>
          <button
            onClick={handleTestSMS}
            disabled={smsLoading}
            className="inline-flex items-center px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
          >
            <FiSmartphone className="mr-2 text-primary-600" />
            {smsLoading ? 'Testing...' : 'Verify Notifications'}
          </button>
        </div>
      </div>

      {/* Clean Notification Alert System */}
      {alerts.length > 0 && (
        <div className="bg-rose-50/50 border border-rose-200/50 rounded-2xl p-5 shadow-xs">
          <h3 className="text-md font-bold text-rose-900 flex items-center mb-3">
            <FiAlertTriangle className="mr-2 text-lg text-rose-600 animate-bounce" /> Unresolved Grid Diagnostics ({alerts.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alerts.map((alert) => (
              <div key={alert._id} className="flex justify-between items-center bg-white p-3.5 rounded-xl border border-rose-100 shadow-xs">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-600"></span>
                    <h4 className="text-xs font-black text-slate-800">{alert.title}</h4>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 font-semibold">{alert.message}</p>
                  <span className="text-[9px] text-slate-400 mt-1.5 block font-semibold">
                    Detected at {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <button
                  onClick={() => handleResolveAlert(alert._id)}
                  className="flex items-center text-[10px] font-bold text-emerald-600 hover:text-white px-2.5 py-1 bg-emerald-50 rounded-lg border border-emerald-250 hover:bg-emerald-600 transition"
                >
                  <FiCheckCircle className="mr-1" /> Clear
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Simplified Parameters Gauges */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl shadow-xs p-5 border border-slate-100 flex flex-col justify-center items-center hover-lift">
          <span className="text-[10px] text-slate-450 font-bold uppercase tracking-wider">Voltage</span>
          <span className="text-xl font-black text-slate-800 mt-1">
            {telemetry ? `${telemetry.voltage} V` : '---'}
          </span>
          <span className="text-[9px] text-emerald-500 font-bold mt-1 bg-emerald-50 px-1.5 py-0.5 rounded">Standard</span>
        </div>
        <div className="bg-white rounded-2xl shadow-xs p-5 border border-slate-100 flex flex-col justify-center items-center hover-lift">
          <span className="text-[10px] text-slate-450 font-bold uppercase tracking-wider">Current</span>
          <span className="text-xl font-black text-slate-800 mt-1">
            {telemetry ? `${telemetry.current} A` : '---'}
          </span>
          <span className="text-[9px] text-slate-400 mt-1">Aggregate</span>
        </div>
        <div className="bg-white rounded-2xl shadow-xs p-5 border border-slate-100 flex flex-col justify-center items-center hover-lift">
          <span className="text-[10px] text-slate-450 font-bold tracking-wider uppercase">Current Usage</span>
          <span className="text-xl font-black text-primary-600 mt-1">
            {telemetry ? `${telemetry.activePower} W` : '---'}
          </span>
          <span className="text-[9px] text-slate-400 mt-1 flex items-center">
            <FiZap className="text-amber-500 mr-0.5" /> Live Power
          </span>
        </div>
        <div className="bg-white rounded-2xl shadow-xs p-5 border border-slate-100 flex flex-col justify-center items-center hover-lift">
          <span className="text-[10px] text-slate-450 font-bold uppercase tracking-wider">Energy Efficiency</span>
          <span className="text-xl font-black text-slate-800 mt-1">
            {telemetry ? `${(telemetry.powerFactor * 100).toFixed(0)}%` : '---'}
          </span>
          <span className="text-[9px] text-emerald-500 font-bold mt-1 bg-emerald-50 px-1.5 py-0.5 rounded">Excellent</span>
        </div>
        <div className="bg-white rounded-2xl shadow-xs p-5 border border-slate-100 flex flex-col justify-center items-center hover-lift">
          <span className="text-[10px] text-slate-450 font-bold uppercase tracking-wider">Grid Frequency</span>
          <span className="text-xl font-black text-slate-800 mt-1">
            {telemetry ? `${telemetry.frequency} Hz` : '---'}
          </span>
          <span className="text-[9px] text-slate-400 mt-1">Synchronized</span>
        </div>
        <div className="bg-white rounded-2xl shadow-xs p-5 border border-slate-100 flex flex-col justify-center items-center hover-lift">
          <span className="text-[10px] text-slate-450 font-bold uppercase tracking-wider">Total Consumption</span>
          <span className="text-xl font-black text-blue-600 mt-1">
            {telemetry ? `${telemetry.cumulativeEnergy.toFixed(2)} kWh` : '---'}
          </span>
          <span className="text-[9px] text-slate-400 mt-1">Billing Cycle</span>
        </div>
      </div>

      {/* Main Dashboard Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: live graph */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 md:p-8">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FiActivity className="text-primary-600" /> Live Energy Analytics
                </h2>
                <p className="text-xs text-slate-400 font-semibold mt-0.5">Real-time usage feeds updating automatically every 3 seconds.</p>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {['1h', '6h', '24h', '7d'].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition ${activeFilter === filter ? 'bg-white text-primary-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-80 relative">
              {recentData.length > 0 ? (
                <Line data={chartData} options={chartOptions} />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400">
                  Waiting for live smart meter telemetry data stream...
                </div>
              )}
            </div>
          </div>

          {/* AI Insights & Observations Panel */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 md:p-8">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
              <FiShield className="text-indigo-600" /> Proactive AI Insights
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-indigo-50/50 border border-indigo-100/50 rounded-xl space-y-1">
                <h4 className="text-xs font-black text-indigo-950">💡 Load Optimization suggestion</h4>
                <p className="text-xs text-indigo-900 leading-relaxed font-semibold">
                  {currentDraw > 2500 ? (
                    "High electricity demand detected. Shifting your heavy cooling appliances like the Air Conditioner to run after 9 PM will avoid high-tier tariff peak rates."
                  ) : (
                    "Your current aggregate grid load is extremely stable. This is the optimal window to run appliances like the Washing Machine."
                  )}
                </p>
              </div>
              <div className="p-4 bg-emerald-50/50 border border-emerald-100/50 rounded-xl space-y-1">
                <h4 className="text-xs font-black text-emerald-950">🌱 Carbon Footprint update</h4>
                <p className="text-xs text-emerald-900 leading-relaxed font-semibold">
                  {highestAppliance && highestAppliance.state ? (
                    `Your ${highestAppliance.name} is currently your highest consumer drawing ${highestAppliance.powerDraw}W. Turn it off to reduce carbon emissions by ${((highestAppliance.powerDraw / 1000) * 0.82).toFixed(2)} kg CO₂ per hour.`
                  ) : (
                    "Eco Impact is highly favorable. Most heavy duty heating & cooling loads are powered down or in energy-saving modes."
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Smart Appliance Controls & Energy Summary */}
        <div className="space-y-8">
          
          {/* Smart Appliance Controls */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 md:p-8 flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FiPower className="text-primary-600" /> Smart Device Controls
              </h2>
              <button 
                onClick={() => setShowAddModal(true)}
                className="text-xs font-bold text-primary-600 bg-primary-50 px-3 py-1.5 rounded-lg hover:bg-primary-100 flex items-center transition"
              >
                <FiPlus className="mr-1" /> Add Device
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-6 font-semibold">Remote switches to power down heavy appliances and protect your breaker lines.</p>
            <div className="space-y-4">
              {relays.map((relay) => {
                const appTelemetry = telemetry?.appliances?.find(a => a.name === relay.name)
                const draw = appTelemetry?.powerDraw || 0
                const limit = appTelemetry?.threshold || 1000
                const isOverThreshold = relay.state && draw > limit

                return (
                  <div key={relay.name} className={`p-4 rounded-xl border transition duration-200 ${relay.state ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-100 opacity-60'}`}>
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-sm">{relay.name}</h3>
                        <div className="mt-1 flex items-center gap-2">
                          {relay.state ? (
                            <>
                              <span className={`text-xs font-bold ${isOverThreshold ? 'text-rose-600 animate-pulse' : 'text-emerald-600'}`}>
                                Active: {draw} W
                              </span>
                              <span className="text-slate-350 text-[10px]">|</span>
                              <span className="text-[10px] text-slate-400 font-semibold">
                                Limit: {limit}W
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-bold text-slate-400">Powered Down</span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleRelay(relay.name, relay.state)}
                        disabled={relayLoading[relay.name]}
                        className={`h-9 w-16 rounded-full p-1 transition-colors duration-200 focus:outline-none flex items-center ${relay.state ? 'bg-emerald-500 justify-end' : 'bg-slate-200 justify-start'}`}
                      >
                        <span className="bg-white w-7 h-7 rounded-full shadow-md transform duration-200 flex items-center justify-center">
                          {relayLoading[relay.name] ? (
                            <span className="animate-spin h-3.5 w-3.5 border-b-2 border-slate-600 rounded-full"></span>
                          ) : (
                            <FiPower className={`text-xs ${relay.state ? 'text-emerald-600' : 'text-slate-400'}`} />
                          )}
                        </span>
                      </button>
                    </div>
                    {isOverThreshold && (
                      <div className="mt-2.5 text-[10px] text-rose-700 font-bold bg-rose-50 p-2 rounded-lg border border-rose-200 flex items-center gap-1.5">
                        <FiAlertTriangle className="animate-bounce" /> Usage exceeds threshold safety limit!
                      </div>
                    )}
                    {/* Delete button (hidden by default, shown on hover/focus) */}
                    <button 
                      onClick={() => handleRemoveDevice(relay.name)}
                      className="mt-3 text-[10px] font-bold text-rose-500 flex items-center gap-1 opacity-0 hover:opacity-100 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    >
                      <FiTrash2 /> Remove Device
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Energy Summary Section */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 md:p-8">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
              <FiTrendingUp className="text-primary-600" /> Dynamic Energy Summary
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                <span className="text-xs text-slate-450 font-bold">Estimated Cost (Today)</span>
                <span className="text-sm font-black text-slate-800">₹{estimatedDailyCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                <span className="text-xs text-slate-450 font-bold">Peak Demand Hour</span>
                <span className="text-sm font-black text-slate-800">07:00 PM - 09:00 PM</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                <span className="text-xs text-slate-450 font-bold">Highest Active Device</span>
                <span className="text-sm font-black text-rose-600">
                  {highestAppliance && highestAppliance.state ? highestAppliance.name : 'None'}
                </span>
              </div>
              <div className="flex justify-between items-center pb-2">
                <span className="text-xs text-slate-450 font-bold">Carbon Offset Equivalent</span>
                <span className="text-sm font-black text-emerald-600">🍃 Standard Green Class</span>
              </div>
              <div className="p-3 bg-emerald-50/50 border border-emerald-100/50 rounded-xl text-[10px] text-emerald-700 font-semibold leading-relaxed">
                💡 **SaaS Suggestion**: Schedule your heavy AC cooling or heating loads to start dynamically during low tariff slots to lower average utility overhead by 12%.
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Add Device Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                <FiZap className="text-primary-600" /> Add Custom Device
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700 p-1">
                <FiX className="text-xl" />
              </button>
            </div>
            <form onSubmit={handleAddDevice} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Device Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. EV Charger, Pool Pump"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm font-semibold"
                  value={newDevice.name}
                  onChange={(e) => setNewDevice({...newDevice, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Base Power (Watts)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 3500"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm font-semibold"
                    value={newDevice.basePower}
                    onChange={(e) => setNewDevice({...newDevice, basePower: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Max Threshold (Watts)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 4000"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm font-semibold"
                    value={newDevice.threshold}
                    onChange={(e) => setNewDevice({...newDevice, threshold: e.target.value})}
                  />
                </div>
              </div>
              <p className="text-[10px] text-slate-500 font-semibold bg-blue-50 p-2 rounded-lg border border-blue-100">
                This device will be immediately synced to the AI Simulator and will begin streaming telemetry data.
              </p>
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingDevice}
                  className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-bold transition shadow-sm disabled:opacity-50"
                >
                  {isAddingDevice ? 'Adding...' : 'Add Device'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default IotDashboard
