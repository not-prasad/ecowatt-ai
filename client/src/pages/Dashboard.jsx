import { useState, useEffect, useContext } from 'react'
import { Line, Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import api from '../utils/api'
import AuthContext from '../context/AuthContext'
import { FiTrendingUp, FiDollarSign, FiZap, FiAlertCircle, FiChevronRight, FiGrid } from 'react-icons/fi'
import { Link } from 'react-router-dom'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const Dashboard = () => {
  const { user } = useContext(AuthContext)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [predictions, setPredictions] = useState([])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [statsRes, predictionsRes] = await Promise.all([
        api.get('/history/stats'),
        api.get('/predictions')
      ])
      setStats(statsRes.data.data)
      setPredictions(predictionsRes.data.data.slice(0, 5))
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const chartData = stats?.history ? {
    labels: stats.history.map(bill => `${bill.month}/${bill.year}`).reverse(),
    datasets: [
      {
        label: 'Bill Amount (INR)',
        data: stats.history.map(bill => bill.billAmount).reverse(),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.2,
        fill: true
      }
    ]
  } : null

  const consumptionData = stats?.history ? {
    labels: stats.history.map(bill => `${bill.month}/${bill.year}`).reverse(),
    datasets: [
      {
        label: 'Consumption (kWh)',
        data: stats.history.map(bill => bill.consumption).reverse(),
        backgroundColor: 'rgba(34, 197, 94, 0.7)',
        borderRadius: 6
      }
    ]
  } : null

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Greetings Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-md mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight">
            Welcome back, <span className="text-primary-400">{user?.name}</span>! ⚡
          </h1>
          <p className="text-sm text-slate-300 mt-2 max-w-xl">
            EcoWatt AI is monitoring your smart home parameters. Check your real-time usage or forecast your next monthly bill.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/iot-dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
          >
            <FiGrid /> Live Usage Stream <FiChevronRight />
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 hover-lift">
          <div className="flex items-center">
            <div className="p-3.5 rounded-xl bg-blue-50 text-blue-600">
              <FiDollarSign className="text-2xl" />
            </div>
            <div className="ml-4">
              <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Average Bill</p>
              <p className="text-2xl font-black text-slate-800 mt-1">
                ₹{stats?.averageBill?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 hover-lift">
          <div className="flex items-center">
            <div className="p-3.5 rounded-xl bg-green-50 text-green-600">
              <FiZap className="text-2xl" />
            </div>
            <div className="ml-4">
              <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Avg Power Consumed</p>
              <p className="text-2xl font-black text-slate-800 mt-1">
                {stats?.averageConsumption?.toFixed(1) || '0'} <span className="text-sm font-semibold text-slate-450">kWh</span>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 hover-lift">
          <div className="flex items-center">
            <div className="p-3.5 rounded-xl bg-purple-50 text-purple-600">
              <FiTrendingUp className="text-2xl" />
            </div>
            <div className="ml-4">
              <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Highest Bill</p>
              <p className="text-2xl font-black text-slate-800 mt-1">
                ₹{stats?.highestBill?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 hover-lift">
          <div className="flex items-center">
            <div className="p-3.5 rounded-xl bg-amber-50 text-amber-600">
              <FiAlertCircle className="text-2xl" />
            </div>
            <div className="ml-4">
              <p className="text-xs font-bold text-slate-450 uppercase tracking-wider">Billing Cycles</p>
              <p className="text-2xl font-black text-slate-800 mt-1">
                {stats?.totalBills || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {chartData && (
          <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 hover-lift">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Utility Cost History</h2>
            <div className="h-64 relative">
              <Line data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        )}

        {consumptionData && (
          <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 hover-lift">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Consumption History (kWh)</h2>
            <div className="h-64 relative">
              <Bar data={consumptionData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        )}
      </div>

      {/* Recent Predictions */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 hover-lift">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Recent Smart Estimates</h2>
        {predictions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Planning Profile</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Estimated Bill</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Estimated Units (kWh)</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {predictions.map((pred) => (
                  <tr key={pred._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-bold capitalize">
                      {pred.predictionType === 'monthly' ? 'Monthly Bill' : 'Event Budget'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-semibold">
                      ₹{pred.predictedAmount?.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                        <FiZap className="mr-1" /> {pred.predictedConsumption?.toFixed(1) || 0} kWh
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 font-semibold">
                      {new Date(pred.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-500 text-sm font-medium">No calculations found. Try out the Smart Planner to estimate your costs!</p>
        )}
      </div>
    </div>
  )
}

export default Dashboard
