const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

// Load env variables from server directory
dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/electricity-bill-prediction';

// Define/import models
const userSchema = new mongoose.Schema({}, { strict: false });
const telemetrySchema = new mongoose.Schema({}, { strict: false });
const alertSchema = new mongoose.Schema({}, { strict: false });
const historySchema = new mongoose.Schema({}, { strict: false });
const predictionSchema = new mongoose.Schema({}, { strict: false });

const User = mongoose.model('User', userSchema, 'users');
const Telemetry = mongoose.model('Telemetry', telemetrySchema, 'telemeries'); // check actual collection name or fallback
const AnomalyAlert = mongoose.model('AnomalyAlert', alertSchema, 'anomalyalerts');
const BillHistory = mongoose.model('BillHistory', historySchema, 'billhistories');
const Prediction = mongoose.model('Prediction', predictionSchema, 'predictions');

async function inspect() {
  try {
    console.log('Connecting to MongoDB at:', MONGODB_URI);
    await mongoose.connect(MONGODB_URI);
    console.log('Connected successfully.\n');

    // 1. User
    const user = await User.findOne();
    if (!user) {
      console.log('=== NO USER FOUND ===\n');
    } else {
      console.log('=== USER INFORMATION ===');
      console.log(`Name: ${user.get('name')}`);
      console.log(`Email: ${user.get('email')}`);
      console.log(`Tariff Rate: ${user.get('tariffRate') || 0.12} / kWh`);
      console.log(`Phone/Address: ${user.get('address')}`);
      console.log();
    }

    // Determine target user id
    const userId = user ? user._id : null;

    // 2. Check collections list
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    const colNames = collections.map(c => c.name);
    console.log('Collections present in database:', colNames.join(', '));
    console.log();

    // 3. Telemetry - try both 'telemetries' and 'telemetry' as name depending on mongoose pluralization
    const telemetryColName = colNames.find(c => c.toLowerCase().includes('telemetry') || c.toLowerCase().includes('telemeries')) || 'telemetries';
    const DynamicTelemetry = mongoose.model('DynamicTelemetry', telemetrySchema, telemetryColName);

    const latestTelemetry = await DynamicTelemetry.findOne(userId ? { user: userId } : {}).sort({ timestamp: -1 });
    if (!latestTelemetry) {
      console.log('=== NO TELEMETRY FOUND ===\n');
    } else {
      console.log('=== LATEST TELEMETRY ===');
      console.log(`Timestamp: ${latestTelemetry.get('timestamp') || latestTelemetry.get('createdAt')}`);
      console.log(`Voltage: ${latestTelemetry.get('voltage')} V`);
      console.log(`Current: ${latestTelemetry.get('current')} A`);
      console.log(`Active Power: ${latestTelemetry.get('activePower')} W`);
      console.log(`Power Factor: ${latestTelemetry.get('powerFactor')}`);
      console.log(`Frequency: ${latestTelemetry.get('frequency')} Hz`);
      console.log(`Cumulative Energy: ${latestTelemetry.get('cumulativeEnergy')} kWh`);
      console.log('Appliances:');
      const apps = latestTelemetry.get('appliances') || [];
      apps.forEach(app => {
        console.log(`  - ${app.name}: State=${app.state ? 'ON' : 'OFF'}, PowerDraw=${app.powerDraw}W, Threshold=${app.threshold}W`);
      });
      console.log();
    }

    // 4. Alerts
    const activeAlerts = await AnomalyAlert.find(userId ? { user: userId, resolved: false } : { resolved: false }).sort({ timestamp: -1 });
    console.log(`=== ACTIVE ALERTS (${activeAlerts.length}) ===`);
    activeAlerts.forEach((alert, idx) => {
      console.log(`${idx + 1}. [${alert.get('severity').toUpperCase()}] ${alert.get('title')}: ${alert.get('message')}`);
    });
    console.log();

    // 5. Bill History
    const histories = await BillHistory.find(userId ? { user: userId } : {}).sort({ year: -1, month: -1 });
    console.log(`=== BILL HISTORY (${histories.length} records) ===`);
    histories.forEach(h => {
      console.log(`  - Month/Year: ${h.get('month')}/${h.get('year')} | Consumption: ${h.get('consumption')} kWh | Amount: $${h.get('billAmount')} | Paid: ${h.get('paid')}`);
    });
    console.log();

    // 6. Predictions
    const predictions = await Prediction.find(userId ? { user: userId } : {}).sort({ createdAt: -1 }).limit(3);
    console.log(`=== RECENT PREDICTIONS (${predictions.length}) ===`);
    predictions.forEach((p, idx) => {
      console.log(`  - Date: ${p.get('createdAt')} | Type: ${p.get('predictionType')} | Amount: $${p.get('predictedAmount')} | Consumption: ${p.get('predictedConsumption')} kWh | Confidence: ${p.get('confidence')}%`);
    });
    console.log();

  } catch (error) {
    console.error('Error during database inspection:', error);
  } finally {
    await mongoose.disconnect();
  }
}

inspect();
