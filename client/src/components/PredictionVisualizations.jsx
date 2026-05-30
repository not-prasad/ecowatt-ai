import { Bar, Pie, Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

const PredictionVisualizations = ({ prediction, historicalData = null }) => {
  if (!prediction) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-500">No prediction data available for visualization</p>
      </div>
    )
  }

  // Get prediction values
  const predictedAmount = prediction.predictedAmount || 0
  const predictedConsumption = prediction.predictedConsumption || 0
  
  // Bar Chart Data - Comparison
  const barData = {
    labels: ['Predicted Amount', 'Average Bill', 'Highest Bill'],
    datasets: [
      {
        label: 'Amount (INR)',
        data: [
          predictedAmount,
          historicalData?.averageBill || predictedAmount * 0.9,
          historicalData?.highestBill || predictedAmount * 1.2
        ],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(34, 197, 94, 0.8)',
          'rgba(239, 68, 68, 0.8)'
        ],
        borderColor: [
          'rgba(59, 130, 246, 1)',
          'rgba(34, 197, 94, 1)',
          'rgba(239, 68, 68, 1)'
        ],
        borderWidth: 1
      }
    ]
  }

  // Pie Chart Data - Consumption Breakdown (if available)
  const pieData = predictedConsumption > 0 ? {
    labels: ['Predicted Consumption', 'Remaining Capacity'],
    datasets: [
      {
        data: [
          predictedConsumption,
          Math.max(0, 1000 - predictedConsumption) // Assuming 1000 kWh as max
        ],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(229, 231, 235, 0.8)'
        ],
        borderColor: [
          'rgba(59, 130, 246, 1)',
          'rgba(229, 231, 235, 1)'
        ],
        borderWidth: 1
      }
    ]
  } : null

  // Line Chart Data - Trend (if historical data available)
  let lineData = null;
  if (historicalData?.history && historicalData.history.length > 0) {
    const histLabels = historicalData.history.map(bill => `${bill.month}/${bill.year}`).reverse();
    const histData = historicalData.history.map(bill => bill.billAmount).reverse();
    
    lineData = {
      labels: [...histLabels, 'Predicted'],
      datasets: [
        {
          label: 'Historical Bills',
          data: [...histData, null],
          borderColor: 'rgba(34, 197, 94, 1)',
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          tension: 0.1
        },
        {
          label: 'Predicted',
          data: [
            ...histData.slice(0, -1).map(() => null),
            histData[histData.length - 1], // Connect to the last historical point
            predictedAmount
          ],
          borderColor: 'rgba(59, 130, 246, 1)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderDash: [5, 5],
          tension: 0.1
        }
      ]
    };
  }

  const textColor = '#0f172a' // Ensure labels are visible on light backgrounds

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: textColor
        }
      },
      title: {
        display: true,
        text: 'Bill Prediction Analysis',
        color: textColor
      }
    },
    scales: {
      x: {
        ticks: { color: textColor },
        grid: { color: '#e5e7eb' }
      },
      y: {
        ticks: { color: textColor },
        grid: { color: '#e5e7eb' }
      }
    }
  }

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: textColor
        }
      }
    }
  }

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold">Visualizations</h3>
      
      {/* Bar Chart */}
      <div className="bg-white rounded-lg shadow p-6">
        <h4 className="text-lg font-medium mb-4">Comparison Chart</h4>
        <div style={{ height: '300px' }}>
          <Bar data={barData} options={chartOptions} />
        </div>
      </div>

      <div className={`grid grid-cols-1 ${lineData ? 'md:grid-cols-2' : ''} gap-6`}>
        {/* Pie Chart */}
        {pieData && (
          <div className="bg-white rounded-lg shadow p-6">
            <h4 className="text-lg font-medium mb-4">Consumption Breakdown</h4>
            <div style={{ height: '300px' }}>
              <Pie data={pieData} options={pieOptions} />
            </div>
          </div>
        )}

        {/* Line Chart */}
        {lineData && (
          <div className="bg-white rounded-lg shadow p-6">
            <h4 className="text-lg font-medium mb-4">Trend Analysis</h4>
            <div style={{ height: '300px' }}>
              <Line data={lineData} options={chartOptions} />
            </div>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">Predicted Amount</p>
          <p className="text-2xl font-bold text-blue-600">
            ₹{predictedAmount.toFixed(2)}
          </p>
        </div>
        {predictedConsumption > 0 && (
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">Predicted Consumption</p>
            <p className="text-2xl font-bold text-green-600">
              {predictedConsumption.toFixed(2)} kWh
            </p>
          </div>
        )}
        {(prediction.confidence || prediction.confidence === 0) && (
          <div className="bg-purple-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">Confidence</p>
            <p className="text-2xl font-bold text-purple-600">
              {(prediction.confidence || 0).toFixed(0)}%
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default PredictionVisualizations

