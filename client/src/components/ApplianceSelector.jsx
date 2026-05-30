import { useState } from 'react'
import { 
  FiWind, // Fan
  FiBox, // Refrigerator
  FiMonitor, // TV & Computer
  FiZap, // AC/Light
  FiDroplet, // Washing Machine
  FiCoffee, // Microwave
  FiRadio, // Radio/Speaker
  FiBattery, // Charger
  FiWifi // Router
} from 'react-icons/fi'

const appliances = [
  { id: 'fan', name: 'Fan', icon: FiWind, defaultPower: 75, defaultHours: 8 },
  { id: 'refrigerator', name: 'Refrigerator', icon: FiBox, defaultPower: 150, defaultHours: 24 },
  { id: 'tv', name: 'TV', icon: FiMonitor, defaultPower: 100, defaultHours: 6 },
  { id: 'ac', name: 'Air Conditioner', icon: FiZap, defaultPower: 2000, defaultHours: 8 },
  { id: 'washing', name: 'Washing Machine', icon: FiDroplet, defaultPower: 500, defaultHours: 2 },
  { id: 'microwave', name: 'Microwave', icon: FiCoffee, defaultPower: 1000, defaultHours: 0.5 },
  { id: 'computer', name: 'Computer/Laptop', icon: FiMonitor, defaultPower: 100, defaultHours: 8 },
  { id: 'router', name: 'WiFi Router', icon: FiWifi, defaultPower: 10, defaultHours: 24 },
  { id: 'light', name: 'LED Light', icon: FiZap, defaultPower: 10, defaultHours: 12 },
  { id: 'charger', name: 'Phone Charger', icon: FiBattery, defaultPower: 5, defaultHours: 4 }
]

const ApplianceSelector = ({ onSelect, selectedAppliances = [] }) => {
  const [customPower, setCustomPower] = useState({})
  const [customHours, setCustomHours] = useState({})
  const [customQuantity, setCustomQuantity] = useState({})

  const handleApplianceClick = (appliance) => {
    const isSelected = selectedAppliances.some(a => a.id === appliance.id)
    
    if (isSelected) {
      // Remove if already selected
      onSelect(selectedAppliances.filter(a => a.id !== appliance.id))
    } else {
      // Add new appliance
      const newAppliance = {
        id: appliance.id,
        name: appliance.name,
        powerRating: customPower[appliance.id] || appliance.defaultPower,
        quantity: customQuantity[appliance.id] || 1,
        usageHours: customHours[appliance.id] || appliance.defaultHours
      }
      onSelect([...selectedAppliances, newAppliance])
    }
  }

  const updateAppliance = (id, field, value) => {
    const updated = selectedAppliances.map(app => {
      if (app.id === id) {
        return { ...app, [field]: parseFloat(value) || 0 }
      }
      return app
    })
    onSelect(updated)
  }

  return (
    <div className="space-y-6">
      {/* Appliance Grid */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Select Appliances</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {appliances.map((appliance) => {
            const Icon = appliance.icon
            const isSelected = selectedAppliances.some(a => a.id === appliance.id)
            
            return (
              <button
                key={appliance.id}
                type="button"
                onClick={() => handleApplianceClick(appliance)}
                className={`p-4 rounded-lg border-2 transition-all ${
                  isSelected
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-primary-300'
                }`}
              >
                <Icon className={`text-3xl mx-auto mb-2 ${
                  isSelected ? 'text-primary-600' : 'text-gray-400'
                }`} />
                <p className={`text-sm font-medium ${
                  isSelected ? 'text-primary-700' : 'text-gray-600'
                }`}>
                  {appliance.name}
                </p>
                {isSelected && (
                  <span className="text-xs text-primary-600 mt-1 block">✓ Selected</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Selected Appliances Details */}
      {selectedAppliances.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Configure Selected Appliances</h3>
          <div className="space-y-4">
            {selectedAppliances.map((appliance) => {
              const applianceInfo = appliances.find(a => a.id === appliance.id)
              const Icon = applianceInfo?.icon || FiZap
              
              return (
                <div key={appliance.id} className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center mb-3">
                    <Icon className="text-2xl text-primary-600 mr-3" />
                    <h4 className="font-semibold">{appliance.name}</h4>
                    <button
                      type="button"
                      onClick={() => onSelect(selectedAppliances.filter(a => a.id !== appliance.id))}
                      className="ml-auto text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Power (Watts)
                      </label>
                      <input
                        type="number"
                        value={appliance.powerRating}
                        onChange={(e) => updateAppliance(appliance.id, 'powerRating', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                        min="1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Quantity
                      </label>
                      <input
                        type="number"
                        value={appliance.quantity}
                        onChange={(e) => updateAppliance(appliance.id, 'quantity', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                        min="1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Hours/Day
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={appliance.usageHours}
                        onChange={(e) => updateAppliance(appliance.id, 'usageHours', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                        min="0"
                        max="24"
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default ApplianceSelector

