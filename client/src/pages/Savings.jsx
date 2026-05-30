import { useState, useEffect } from 'react'
import api from '../utils/api'
import { FiZap, FiDollarSign, FiTrendingDown } from 'react-icons/fi'

const Savings = () => {
  const [suggestions, setSuggestions] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSuggestions()
  }, [])

  const fetchSuggestions = async () => {
    try {
      const response = await api.get('/savings/suggestions')
      setSuggestions(response.data.data)
    } catch (error) {
      console.error('Error fetching suggestions:', error)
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

  const getIcon = (type) => {
    switch (type) {
      case 'peak_hours':
        return <FiTrendingDown className="text-blue-600 text-2xl" />
      case 'appliances':
        return <FiZap className="text-green-600 text-2xl" />
      case 'thermostat':
        return <FiZap className="text-purple-600 text-2xl" />
      case 'lighting':
        return <FiZap className="text-yellow-600 text-2xl" />
      case 'insulation':
        return <FiZap className="text-orange-600 text-2xl" />
      default:
        return <FiZap className="text-gray-600 text-2xl" />
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Savings Suggestions</h1>

      {suggestions?.suggestions && suggestions.suggestions.length > 0 ? (
        <>
          {/* Summary Card */}
          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg shadow-lg p-6 mb-8 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm mb-2">Total Potential Savings</p>
                <p className="text-4xl font-bold">
                  ₹{suggestions.totalPotentialSavings.toFixed(2)}/month
                </p>
                <p className="text-green-100 text-sm mt-2">
                  ₹{(suggestions.totalPotentialSavings * 12).toFixed(2)}/year
                </p>
              </div>
              <FiDollarSign className="text-6xl text-green-200" />
            </div>
          </div>

          {/* Suggestions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {suggestions.suggestions.map((suggestion, index) => (
              <div key={index} className="bg-white rounded-lg shadow p-6">
                <div className="flex items-start">
                  <div className="p-3 rounded-full bg-gray-100 mr-4">
                    {getIcon(suggestion.type)}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {suggestion.title}
                    </h3>
                    <p className="text-gray-600 mb-4">{suggestion.message}</p>
                    {suggestion.action && (
                      <p className="text-sm text-primary-600 font-medium mb-3">
                        💡 {suggestion.action}
                      </p>
                    )}
                    <div className="bg-green-50 rounded-md p-3">
                      <p className="text-sm text-gray-600">Potential Monthly Savings</p>
                      <p className="text-2xl font-bold text-green-600">
                        ₹{suggestion.potentialSavings.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Current Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Average Bill</h3>
              <p className="text-3xl font-bold text-gray-900">
                ₹{suggestions.averageBill?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Average Consumption</h3>
              <p className="text-3xl font-bold text-gray-900">
                {suggestions.averageConsumption?.toFixed(2) || '0'} kWh
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <FiZap className="text-6xl text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">No Suggestions Yet</h2>
          <p className="text-gray-600 mb-6">
            Add your bill history to get personalized savings suggestions
          </p>
          <a
            href="/history"
            className="inline-block bg-primary-600 text-white px-6 py-3 rounded-md hover:bg-primary-700"
          >
            Add Bill History
          </a>
        </div>
      )}
    </div>
  )
}

export default Savings

