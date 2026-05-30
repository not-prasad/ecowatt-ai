const axios = require('axios');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Register the User schema so Mongoose knows about the User model
require('../models/User');

// Load environment variables
dotenv.config();

const API_URL = process.env.API_URL || 'http://localhost:5000/api/iot';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/electricity-bill-prediction';

// Simulation Configuration
let simulationMode = 'NORMAL'; // NORMAL, THEFT, OVERLOAD
let updateInterval = 3000; // Send telemetry every 3 seconds

// Local Appliance States (Dynamic)
let applianceStates = {};

let cumulativeEnergy = 142.5; // Start value in kWh
let userId = null;

// Periodically sync user devices
async function syncUserDevices() {
  if (!userId) return;
  try {
    const User = mongoose.model('User');
    const user = await User.findById(userId);
    if (user && user.smartDevices) {
      const updatedStates = {};
      user.smartDevices.forEach(device => {
        // Keep existing ON/OFF state if already in simulation, otherwise default from DB
        const existingState = applianceStates[device.name]?.state;
        updatedStates[device.name] = {
          basePower: device.basePower,
          variance: device.variance,
          threshold: device.threshold,
          state: existingState !== undefined ? existingState : device.state
        };
      });
      applianceStates = updatedStates;
    }
  } catch (err) {
    console.error("⚠️ Failed to sync dynamic devices:", err.message);
  }
}

// Connect to MongoDB to get a valid User ID
async function initSimulator() {
  try {
    console.log('🔌 Connecting to MongoDB to fetch a user...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    // Get the user by configured email, or fallback to the most recently active user
    const User = mongoose.model('User');
    const targetEmail = process.env.SIMULATOR_USER_EMAIL;
    let user = null;
    
    if (targetEmail) {
      user = await User.findOne({ email: targetEmail });
    }
    
    if (!user) {
      // Fallback to the user who was most recently active/updated
      user = await User.findOne().sort({ updatedAt: -1 });
    }
    
    if (!user) {
      console.error('❌ No users found in MongoDB! Please register a user first on the dashboard.');
      process.exit(1);
    }
    
    userId = user._id.toString();
    console.log(`✅ Linked simulator to User: ${user.name} (${user.email})`);
    
    // Initial sync of custom devices
    await syncUserDevices();

    // Re-sync devices every 30 seconds to catch any newly added devices from UI
    setInterval(syncUserDevices, 30000);
    
    // Disconnect so we don't interfere with the main server's DB connections (Actually don't disconnect so interval works!)
    // await mongoose.disconnect();
    
    startSimulationLoop();
  } catch (error) {
    console.error('❌ Initialization error:', error.message);
    console.log('Retry in 5 seconds...');
    setTimeout(initSimulator, 5000);
  }
}

// Generate values for this step
function generateTelemetry() {
  let totalActivePower = 0;
  const appliancesPayload = [];

  // 1. Process each appliance based on ON/OFF state and simulation mode
  for (const [name, config] of Object.entries(applianceStates)) {
    let powerDraw = 0;
    
    if (config.state) {
      // Base random noise
      const noise = (Math.random() - 0.5) * config.variance;
      powerDraw = config.basePower + noise;

      // Apply Anomaly triggers
      if (simulationMode === 'OVERLOAD' && name === 'Refrigerator') {
        powerDraw = 950.0; // Fail compressor - spike draw to 950W (limit is 400W)
      }
    }

    totalActivePower += powerDraw;
    appliancesPayload.push({
      name,
      state: config.state,
      powerDraw: parseFloat(powerDraw.toFixed(1)),
      threshold: config.threshold
    });
  }

  // 2. Base Grid Parameters
  let voltage = 230.0 + (Math.random() - 0.5) * 5.0; // ~230V standard
  let frequency = 50.0 + (Math.random() - 0.5) * 0.2; // ~50Hz Standard
  let powerFactor = 0.95 + (Math.random() - 0.5) * 0.03; // inductive loads

  // Adjust overall grid values for specific modes
  if (simulationMode === 'THEFT') {
    // Current drops to near-zero at main meter, but appliances are still actually running!
    // Simulated bypass theft
    totalActivePower = 12.0; // bypass shows minimal draw (e.g. only leakage)
  } else if (simulationMode === 'OVERLOAD') {
    // Drastically drop efficiency (Power Factor) because a stalling compressor is highly inductive
    powerFactor = 0.65 + (Math.random() - 0.5) * 0.1;
  }

  const current = totalActivePower / (voltage * powerFactor);
  
  // Update cumulative consumption
  // power (watts) * hours -> Wh -> kWh
  const hoursFraction = updateInterval / (3600 * 1000);
  const consumedKwh = (totalActivePower * hoursFraction);
  cumulativeEnergy += consumedKwh;

  return {
    userId,
    voltage: parseFloat(voltage.toFixed(1)),
    current: parseFloat(current.toFixed(2)),
    activePower: parseFloat(totalActivePower.toFixed(1)),
    powerFactor: parseFloat(Math.min(1.0, powerFactor).toFixed(2)),
    frequency: parseFloat(frequency.toFixed(2)),
    cumulativeEnergy: parseFloat(cumulativeEnergy.toFixed(5)),
    appliances: appliancesPayload,
    simulationMode
  };
}

// Post telemetry to backend and get response
async function startSimulationLoop() {
  console.log(`\n🚀 IoT Telemetry Simulator started! Running in mode: ${simulationMode}`);
  console.log('Sending updates every', updateInterval / 1000, 'seconds...');

  setInterval(async () => {
    try {
      const payload = generateTelemetry();
      
      const response = await axios.post(`${API_URL}/telemetry`, payload);
      const { success, relayStates, activeMode } = response.data;

      if (success) {
        // Sync our local simulation appliance states with any relay state overrides from server
        if (relayStates) {
          relayStates.forEach(relay => {
            if (applianceStates[relay.name]) {
              // Update local simulator state based on server commands
              if (applianceStates[relay.name].state !== relay.state) {
                console.log(`⚡ [Relay Command Received]: ${relay.name} toggled to ${relay.state ? 'ON' : 'OFF'}`);
                applianceStates[relay.name].state = relay.state;
              }
            }
          });
        }
        
        // Sync simulation mode if changed on dashboard
        if (activeMode && activeMode !== simulationMode) {
          console.log(`🔄 [Mode Switched]: ${simulationMode} -> ${activeMode}`);
          simulationMode = activeMode;
        }

        console.log(`📡 [Telemetry Sent]: ${payload.activePower} W | Mode: ${simulationMode}`);
      }
    } catch (error) {
      console.error('❌ Telemetry post failed:', error.message);
    }
  }, updateInterval);
}

// Start
initSimulator();
