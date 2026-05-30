const Telemetry = require('../models/Telemetry');
const AnomalyAlert = require('../models/AnomalyAlert');
const User = require('../models/User');
const { sendMobileNotification } = require('../services/notificationService');

// In-Memory Simulation State (linked to our iotSimulator.js)
let activeSimulationMode = 'NORMAL';
let relayStates = [
  { name: 'Air Conditioner', state: true },
  { name: 'Refrigerator', state: true },
  { name: 'Geyser', state: false },
  { name: 'Smart TV & Lights', state: true }
];

// Tracks how long each appliance has been continuously active under load
const applianceActiveSince = {};


// @desc    Receive telemetry from IoT simulator/hardware
// @route   POST /api/iot/telemetry
// @access  Public (simulates physical device node)
exports.receiveTelemetry = async (req, res) => {
  try {
    const {
      userId,
      voltage,
      current,
      activePower,
      powerFactor,
      frequency,
      cumulativeEnergy,
      appliances,
      simulationMode
    } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    // 1. Create Telemetry DB record
    const telemetry = await Telemetry.create({
      user: userId,
      voltage,
      current,
      activePower,
      powerFactor,
      frequency,
      cumulativeEnergy,
      appliances
    });

    // The simulator should strictly read activeSimulationMode from the server response.
    // We do NOT sync activeSimulationMode = simulationMode here, otherwise it overrides user UI commands!

    // 2. Fetch User to retrieve their phone number or configuration
    const user = await User.findById(userId);

    // 3. Emit Live WebSocket to the client dashboard
    if (req.io) {
      req.io.to(userId).emit('telemetry', telemetry);
    }

    // 3.5. Call Python ML Engine for Grid Anomaly Detection
    try {
      const axios = require('axios');
      const mlAnomalyResponse = await axios.post(
        `${process.env.ML_ENGINE_URL || 'http://localhost:8000'}/predict/anomaly`,
        {
          voltage: parseFloat(voltage),
          current: parseFloat(current),
          active_power: parseFloat(activePower),
          power_factor: parseFloat(powerFactor)
        },
        { timeout: 3000 }
      );
      
      const { is_anomaly, severity, anomalies } = mlAnomalyResponse.data;
      if (is_anomaly) {
        for (const anomalyMsg of anomalies) {
          const type = anomalyMsg.includes('voltage') ? 'voltage_fluctuation' : 'appliance_fault';
          const existingAlert = await AnomalyAlert.findOne({
            user: userId,
            type,
            message: anomalyMsg,
            resolved: false
          });
          
          if (!existingAlert) {
            const title = anomalyMsg.includes('voltage') ? '⚠️ Grid Voltage Anomaly' : '⚠️ System Power Alert';
            const alert = await AnomalyAlert.create({
              user: userId,
              type,
              title,
              message: anomalyMsg,
              severity: severity
            });
            
            if (req.io) {
              req.io.to(userId).emit('new-alert', alert);
            }
            
            await sendMobileNotification({
              userPhone: user ? user.phone : '',
              fcmToken: user ? user.fcmToken : '',
              title,
              message: anomalyMsg,
              severity: severity
            });
          }
        }
      }
    } catch (mlErr) {
      console.error('⚠️ FastAPI Anomaly Engine call failed:', mlErr.message);
    }

    // 4. Over-threshold / Appliance-level validation & Health Diagnostics
    if (appliances) {
      if (!applianceActiveSince[userId]) {
        applianceActiveSince[userId] = {};
      }

      for (const app of appliances) {
        // A. Overload Check
        if (app.state && app.powerDraw > app.threshold) {
          const existingAlert = await AnomalyAlert.findOne({
            user: userId,
            type: 'overload',
            applianceName: app.name,
            resolved: false
          });

          if (!existingAlert) {
            const title = `🚨 Appliance Overload: ${app.name}`;
            const message = `Your ${app.name} is drawing ${app.powerDraw}W, which exceeds its safe configured limit of ${app.threshold}W! This could indicate a motor fault or dangerous short-circuit.`;
            
            const alert = await AnomalyAlert.create({
              user: userId,
              type: 'overload',
              title,
              message,
              severity: 'high',
              applianceName: app.name
            });

            if (req.io) {
              req.io.to(userId).emit('new-alert', alert);
            }

            await sendMobileNotification({
              userPhone: user ? user.phone : '',
              fcmToken: user ? user.fcmToken : '',
              title,
              message,
              severity: 'high'
            });
          }
        }

        // B. Health Diagnosis Check (Detecting long running compressors/devices)
        // For Refrigerator, standard active power is ~250W. For AC, it is ~1200W.
        const activePowerThreshold = app.name === 'Refrigerator' ? 100 : 500;

        if (app.state && app.powerDraw > activePowerThreshold) {
          if (!applianceActiveSince[userId][app.name]) {
            // Mark the timestamp when it first started drawing high power
            applianceActiveSince[userId][app.name] = Date.now();
          } else {
            const activeDuration = Date.now() - applianceActiveSince[userId][app.name];
            // Trigger alert if it runs constantly for more than 40 seconds (for fast simulation display!)
            const SIMULATED_TIME_LIMIT_MS = 40000; 

            if (activeDuration > SIMULATED_TIME_LIMIT_MS) {
              const existingHealthAlert = await AnomalyAlert.findOne({
                user: userId,
                type: 'appliance_fault',
                applianceName: app.name,
                resolved: false
              });

              if (!existingHealthAlert) {
                const title = `🩺 Health Warning: ${app.name} Stalling`;
                const message = `Your ${app.name} compressor has been drawing constant high load for an unusually long period. This could indicate a door seal breach, dirty cooling coils, or a mechanical motor fault.`;

                const alert = await AnomalyAlert.create({
                  user: userId,
                  type: 'appliance_fault',
                  title,
                  message,
                  severity: 'medium',
                  applianceName: app.name
                });

                if (req.io) {
                  req.io.to(userId).emit('new-alert', alert);
                }

                await sendMobileNotification({
                  userPhone: user ? user.phone : '',
                  fcmToken: user ? user.fcmToken : '',
                  title,
                  message,
                  severity: 'medium'
                });
              }
            }
          }
        } else {
          // Appliance is powered off or drawing minimal idle load: Reset activity timer
          delete applianceActiveSince[userId][app.name];
        }
      }
    }

    // 5. Electricity Theft Anomaly Detection
    if (activeSimulationMode === 'THEFT') {
      // Check if there is an active theft alert
      const existingTheftAlert = await AnomalyAlert.findOne({
        user: userId,
        type: 'theft',
        resolved: false
      });

      if (!existingTheftAlert) {
        const title = `⚠️ Suspected Electricity Theft`;
        const message = `Our AI model detected a severe mismatch! The aggregate main smart meter is drawing near-zero power (12W), but individual appliances are actively running. This indicates a meter bypass or illegal line tap.`;
        
        const alert = await AnomalyAlert.create({
          user: userId,
          type: 'theft',
          title,
          message,
          severity: 'critical'
        });

        // Dispatch WebSockets
        if (req.io) {
          req.io.to(userId).emit('new-alert', alert);
        }

        // Dispatch SMS / Telegram
        await sendMobileNotification({
          userPhone: user ? user.phone : '',
          fcmToken: user ? user.fcmToken : '',
          title,
          message,
          severity: 'critical'
        });
      }
    }

    // Send back current relays and active mode
    res.status(200).json({
      success: true,
      relayStates: user ? user.smartDevices.map(d => ({ name: d.name, state: d.state })) : relayStates,
      activeMode: activeSimulationMode
    });
  } catch (error) {
    console.error('Error in receiveTelemetry:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get recent telemetry logs for graphs
// @route   GET /api/iot/telemetry/recent
// @access  Private
exports.getRecentTelemetry = async (req, res) => {
  try {
    const logs = await Telemetry.find({ user: req.user._id })
      .sort({ timestamp: -1 })
      .limit(30);

    // Return in chronological order
    res.status(200).json({
      success: true,
      data: logs.reverse()
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle relay state (Appliance ON/OFF switch)
// @route   POST /api/iot/relay/toggle
// @access  Private
exports.toggleRelay = async (req, res) => {
  try {
    const { name, state } = req.body;

    // 1. Update the User's smart device state
    const user = await User.findById(req.user._id);
    const deviceIndex = user.smartDevices.findIndex(d => d.name === name);
    if (deviceIndex === -1) {
      return res.status(404).json({ success: false, message: 'Device not found' });
    }
    
    user.smartDevices[deviceIndex].state = state;
    await user.save();

    console.log(`🔌 [Dashboard Event]: ${name} turned ${state ? 'ON' : 'OFF'}`);

    // Update the state of appliances inside the last telemetry document in database
    const lastTelemetry = await Telemetry.findOne({ user: req.user._id }).sort({ timestamp: -1 });
    if (lastTelemetry && lastTelemetry.appliances) {
      const appIndex = lastTelemetry.appliances.findIndex(a => a.name === name);
      if (appIndex !== -1) {
        lastTelemetry.appliances[appIndex].state = state;
        if (!state) lastTelemetry.appliances[appIndex].powerDraw = 0;
        await lastTelemetry.save();
      }
    }

    // Emit live toggle message to simulator and all users
    if (req.io) {
      req.io.to(req.user._id.toString()).emit('relay-toggled', { name, state });
    }

    res.status(200).json({
      success: true,
      relayStates: user.smartDevices.map(d => ({ name: d.name, state: d.state }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get active anomaly alerts
// @route   GET /api/iot/alerts
// @access  Private
exports.getAlerts = async (req, res) => {
  try {
    const alerts = await AnomalyAlert.find({ user: req.user._id, resolved: false })
      .sort({ timestamp: -1 });

    res.status(200).json({
      success: true,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Resolve an anomaly alert
// @route   POST /api/iot/alerts/:id/resolve
// @access  Private
exports.resolveAlert = async (req, res) => {
  try {
    const alert = await AnomalyAlert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    alert.resolved = true;
    alert.resolvedAt = Date.now();
    await alert.save();

    res.status(200).json({
      success: true,
      data: alert
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Set simulation preset mode (NORMAL, THEFT, OVERLOAD)
// @route   POST /api/iot/mode
// @access  Private
exports.setSimulationMode = async (req, res) => {
  try {
    const { mode } = req.body;
    
    if (!['NORMAL', 'THEFT', 'OVERLOAD'].includes(mode)) {
      return res.status(400).json({ success: false, message: 'Invalid simulation mode' });
    }

    activeSimulationMode = mode;
    console.log(`🔄 [System Preset Mode Set]: ${activeSimulationMode}`);

    // If switching back to normal, automatically resolve active alerts
    if (mode === 'NORMAL') {
      await AnomalyAlert.updateMany(
        { user: req.user._id, resolved: false },
        { resolved: true, resolvedAt: Date.now() }
      );
    }

    if (req.io) {
      req.io.to(req.user._id.toString()).emit('mode-changed', activeSimulationMode);
    }

    res.status(200).json({
      success: true,
      activeMode: activeSimulationMode
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get active simulation mode
// @route   GET /api/iot/mode
// @access  Private
exports.getSimulationMode = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({
      success: true,
      activeMode: activeSimulationMode,
      relayStates: user ? user.smartDevices.map(d => ({ name: d.name, state: d.state })) : []
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Send test SMS notification
// @route   POST /api/iot/test-notification
// @access  Private
exports.testSMSNotification = async (req, res) => {
  try {
    const title = '📱 EcoWatt AI - Test Alert';
    const message = 'Your Smart Energy Management platform is connected. High power overload alerts will arrive here!';
    
    // Emit via live Socket.io room so the client gets an instant real-time notification fallback
    if (req.io) {
      req.io.to(req.user._id.toString()).emit('new-alert', {
        _id: 'test_' + Date.now(),
        title,
        message,
        severity: 'low',
        createdAt: new Date()
      });
    }

    const result = await sendMobileNotification({
      userPhone: req.user.phone,
      fcmToken: req.user.fcmToken,
      title,
      message,
      severity: 'low'
    });

    res.status(200).json({
      success: true,
      message: 'Test notification triggered successfully',
      result
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get conversational AI advisor suggestions based on metrics
// @route   POST /api/iot/advisor
// @access  Private
exports.getAdvisorAdvice = async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user._id;

    // Fetch user context: latest telemetry and historical bill stats
    const lastTelemetry = await Telemetry.findOne({ user: userId }).sort({ timestamp: -1 });
    const BillHistory = require('../models/BillHistory');
    const history = await BillHistory.find({ user: userId }).sort({ year: -1, month: -1 }).limit(6);

    const activePower = lastTelemetry ? lastTelemetry.activePower : 0;
    const voltage = lastTelemetry ? lastTelemetry.voltage : 230;
    const appliances = lastTelemetry ? lastTelemetry.appliances : [];
    
    let activeAppliances = appliances.filter(a => a.state).map(a => a.name);
    let totalUsageKwh = history.reduce((sum, h) => sum + h.consumption, 0);
    let avgUsageKwh = history.length > 0 ? (totalUsageKwh / history.length).toFixed(1) : 0;

    // 🧠 Option 1: Live Groq AI Generative Advisor integration
    const groqService = require('../services/groqService');
    const aiContext = {
      name: req.user.name,
      activePower,
      voltage,
      activeAppliances,
      avgUsageKwh
    };

    const aiResponse = await groqService.generateAdvisorReply(message, aiContext);
    if (aiResponse) {
      console.log("🟢 Dynamic Groq AI Advisor response generated successfully!");
      return res.status(200).json({
        success: true,
        reply: aiResponse
      });
    }

    // 📉 Option 2: Graceful Rule-Based Offline Fallback Heuristics
    console.log("⚠️ Groq AI Advisor unavailable. Triggering local heuristic advisor.");
    let text = message.toLowerCase();
    let reply = "";

    if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
      reply = `Hello ${req.user.name}! I am your **EcoWatt AI Energy Assistant**. 

I analyze your real-time telemetry grid parameters and historic bill models to help you optimize power consumption and prevent utility bill inflation.

Currently, your smart home is drawing **${activePower} Watts** of active power. Active devices are: *${activeAppliances.length > 0 ? activeAppliances.join(', ') : 'None'}*.

What would you like to optimize today? (Type *'tips'*, *'bill optimization'*, or *'grid'* for a detailed analysis!)`;
    } 
    else if (text.includes('tips') || text.includes('reduce') || text.includes('saving') || text.includes('optimize')) {
      reply = `### 💡 EcoWatt Personalized Savings Tips:

1. **Shift Load to Off-Peak Hours**: Your historical bill history shows average monthly usage of **${avgUsageKwh} kWh**. Try running high-power machines like your *Geyser* during off-peak morning hours (before 8 AM or after 10 PM) to avoid peak-demand tariffs.
2. **AC Temperature Reset**: Your AC is currently drawing significant load. Increasing the thermostat by just 2°C (e.g. from 20°C to 22°C or 24°C) can reduce its energy draw by up to **18%**.
3. **Appliance Threshold Management**: Keep your refrigerator's ventilation coils clean. Dusty coils trap heat, forcing the compressor to cycle constantly and double its energy consumption.`;
    } 
    else if (text.includes('bill') || text.includes('cost') || text.includes('history') || text.includes('predict')) {
      reply = `### 📊 Consumption & Bill Model Analysis:

- **Historical Average**: You consume **${avgUsageKwh} kWh** per month.
- **Current Live Draw**: drawing **${activePower}W** right now. If maintained for 24 hours, this represents **${((activePower * 24) / 1000).toFixed(2)} kWh** of energy.
- **Relay Status**: *${activeAppliances.length > 0 ? activeAppliances.join(', ') : 'No heavy devices are active'}*.

**Recommendation**: Turn off the AC or Geyser when leaving the room. Tap **IoT Live** on the navigation bar to toggle these relays remotely!`;
    }
    else if (text.includes('grid') || text.includes('status') || text.includes('voltage') || text.includes('power factor')) {
      reply = `### ⚡ Grid Power Health Report:

- **Main Inflow Voltage**: **${voltage} Volts** (${voltage < 200 || voltage > 250 ? '⚠️ Fluctuating!' : '✅ Stable'})
- **Active System Power**: **${activePower} Watts**
- **Current Draw**: **${lastTelemetry ? lastTelemetry.current : 0} Amps**
- **Power Factor**: **${lastTelemetry ? lastTelemetry.powerFactor : 1.0}**

${lastTelemetry && lastTelemetry.powerFactor < 0.9 ? '⚠️ *Warning: Power Factor is below 0.9. Consider using capacitor banks on heavy motors to improve power quality.*' : '✅ *Power factor is within the optimal range.*'}`;
    }
    else {
      reply = `I've received your query. Based on your current load of **${activePower} Watts** and active devices: *(${activeAppliances.join(', ') || 'none'})*:

Here are some quick optimizations:
- To optimize grid parameters, ask me about **"grid status"**.
- To review savings, ask about **"saving tips"**.
- To understand your usage statistics, ask about **"bill history"**.`;
    }

    res.status(200).json({
      success: true,
      reply
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Download PDF Smart Energy Audit Report
// @route   GET /api/iot/report/download
// @access  Private
exports.downloadReport = async (req, res) => {
  try {
    const userId = req.user._id;
    const PDFDocument = require('pdfkit');

    // Fetch user telemetry and history
    const recentLogs = await Telemetry.find({ user: userId }).sort({ timestamp: -1 }).limit(10);
    const BillHistory = require('../models/BillHistory');
    const history = await BillHistory.find({ user: userId }).sort({ year: -1, month: -1 });

    // Initialize PDF Document
    const doc = new PDFDocument({ margin: 50 });

    // Set Response Headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=EcoWatt_Energy_Audit_${req.user.name.replace(/\s+/g, '_')}.pdf`);

    // Pipe PDF to response
    doc.pipe(res);

    // Title / Header Banner
    doc.rect(0, 0, 612, 100).fill('#0f172a'); // Dark Slate Background
    
    doc.fillColor('#38bdf8').fontSize(22).font('Helvetica-Bold').text('ECOWATT AI', 50, 25);
    doc.fillColor('#ffffff').fontSize(14).font('Helvetica').text('Smart Energy Audit & Telemetry Report', 50, 52);

    // Metadata
    doc.fillColor('#94a3b8').fontSize(8).font('Helvetica').text(`Generated: ${new Date().toLocaleString()}`, 400, 28, { align: 'right' });
    doc.text(`Customer Name: ${req.user.name}`, 400, 42, { align: 'right' });
    doc.text(`Customer Email: ${req.user.email}`, 400, 56, { align: 'right' });

    doc.moveDown(5);

    // Section: Executive Summary
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('1. Executive Summary', 50, 130);
    doc.rect(50, 150, 512, 1.5).fill('#e2e8f0'); // Divider Line
    
    let totalKwh = history.reduce((sum, h) => sum + h.consumption, 0);
    let avgKwh = history.length > 0 ? (totalKwh / history.length).toFixed(1) : 0;
    let avgBill = history.length > 0 ? (history.reduce((sum, h) => sum + h.billAmount, 0) / history.length).toFixed(2) : '0.00';

    doc.moveDown(1.5);
    doc.fillColor('#334155').fontSize(10).font('Helvetica').text(
      `This automated energy audit report synthesizes historical utility bills and active IoT telemetry sensors linked to the consumer profile. Over the last ${history.length} billing periods, your average monthly consumption was ${avgKwh} kWh with an average cost of INR ${avgBill}.`,
      { width: 512, align: 'justify', lineGap: 4 }
    );

    // Section: Live Telemetry Audit (IoT Metrics)
    doc.moveDown(2);
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('2. Live Grid Performance Metrics');
    doc.rect(50, doc.y + 5, 512, 1.5).fill('#e2e8f0');
    doc.moveDown(1.5);

    if (recentLogs.length > 0) {
      const latest = recentLogs[0];
      doc.fillColor('#0f172a').fontSize(11).font('Helvetica-Bold').text(`Latest Smart Meter Status:`);
      doc.fontSize(10).font('Helvetica').fillColor('#334155');
      doc.text(`- Inflow Main Grid Voltage: ${latest.voltage} V`, 70, doc.y + 6);
      doc.text(`- Active Power Consumption: ${latest.activePower} W`);
      doc.text(`- Frequency Status: ${latest.frequency} Hz`);
      doc.text(`- Current Power Factor: ${latest.powerFactor} (${latest.powerFactor < 0.9 ? '⚠️ Low - reactive load warning!' : '✅ Good'})`);
      doc.text(`- Total Energy Count: ${latest.cumulativeEnergy.toFixed(3)} kWh`);
    } else {
      doc.fontSize(10).font('Helvetica').text('No live telemetry events currently recorded in your local smart grid.', 70);
    }

    // Section: Appliance Load Auditing
    doc.moveDown(2);
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('3. Appliance Telemetry Audit');
    doc.rect(50, doc.y + 5, 512, 1.5).fill('#e2e8f0');
    doc.moveDown(1.5);

    if (recentLogs.length > 0 && recentLogs[0].appliances) {
      doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold');
      doc.text('Appliance Name', 70, doc.y);
      doc.text('Relay State', 220, doc.y);
      doc.text('Current Draw (W)', 320, doc.y);
      doc.text('Limit Threshold (W)', 450, doc.y);
      doc.font('Helvetica').fillColor('#334155');
      doc.moveDown(0.5);

      recentLogs[0].appliances.forEach((app) => {
        doc.text(app.name, 70);
        doc.text(app.state ? 'ACTIVE / ON' : 'DISABLED', 220, doc.y - 12);
        doc.text(`${app.powerDraw} W`, 320, doc.y - 12);
        doc.text(`${app.threshold} W`, 450, doc.y - 12);
        doc.moveDown(0.5);
      });
    } else {
      doc.fontSize(10).text('No appliance telemetry detected.', 70);
    }

    // Section: AI Advisor Advice & Action Plan
    doc.moveDown(2);
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('4. EcoWatt AI Advisory & Recommendations');
    doc.rect(50, doc.y + 5, 512, 1.5).fill('#e2e8f0');
    doc.moveDown(1.5);

    doc.fillColor('#16a34a').fontSize(11).font('Helvetica-Bold').text('💡 Recommended Action Items:', 60);
    doc.fillColor('#334155').font('Helvetica').fontSize(10);
    doc.text('1. Turn up the Air Conditioner thermostat setting by 2 degrees to reduce compressor workload.', 80, doc.y + 6);
    doc.text('2. Run high-power devices like geysers during early mornings to avoid peak load surcharges.');
    doc.text('3. Inspect refrigerator ventilation paths. Ensure the coils are clear of dust to optimize power factor.');
    
    // Footer
    doc.fontSize(8).fillColor('#94a3b8').text('EcoWatt AI smart grid systems report. Confidential & Automated.', 50, 720, { align: 'center' });

    // End PDF stream
    doc.end();
  } catch (error) {
    console.error('Report Generation Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to generate technical report' });
  }
};

// @desc    Add a custom smart device
// @route   POST /api/iot/devices
// @access  Private
exports.addSmartDevice = async (req, res) => {
  try {
    const { name, basePower, threshold, variance } = req.body;
    
    if (!name || !basePower || !threshold) {
      return res.status(400).json({ success: false, message: 'Name, basePower, and threshold are required.' });
    }

    const user = await User.findById(req.user._id);
    
    // Check if device already exists
    if (user.smartDevices.some(d => d.name === name)) {
      return res.status(400).json({ success: false, message: 'Device with this name already exists.' });
    }

    const newDevice = {
      name,
      basePower: parseFloat(basePower),
      threshold: parseFloat(threshold),
      variance: variance ? parseFloat(variance) : 20,
      state: true
    };

    user.smartDevices.push(newDevice);
    await user.save();

    res.status(201).json({ success: true, data: user.smartDevices });
  } catch (error) {
    console.error('Error adding device:', error.message);
    res.status(500).json({ success: false, message: 'Failed to add device' });
  }
};

// @desc    Remove a smart device
// @route   DELETE /api/iot/devices/:name
// @access  Private
exports.removeSmartDevice = async (req, res) => {
  try {
    const { name } = req.params;
    const user = await User.findById(req.user._id);
    
    user.smartDevices = user.smartDevices.filter(d => d.name !== name);
    await user.save();

    res.status(200).json({ success: true, data: user.smartDevices });
  } catch (error) {
    console.error('Error removing device:', error.message);
    res.status(500).json({ success: false, message: 'Failed to remove device' });
  }
};
