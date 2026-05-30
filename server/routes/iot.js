const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  receiveTelemetry,
  getRecentTelemetry,
  toggleRelay,
  getAlerts,
  resolveAlert,
  setSimulationMode,
  getSimulationMode,
  testSMSNotification,
  getAdvisorAdvice,
  downloadReport,
  addSmartDevice,
  removeSmartDevice
} = require('../controllers/iotController');

// Simulator open ingest endpoint
router.post('/telemetry', receiveTelemetry);

// Consumer protected routes
router.get('/telemetry/recent', protect, getRecentTelemetry);
router.post('/relay/toggle', protect, toggleRelay);
router.get('/alerts', protect, getAlerts);
router.post('/alerts/:id/resolve', protect, resolveAlert);
router.post('/mode', protect, setSimulationMode);
router.get('/mode', protect, getSimulationMode);
router.post('/test-notification', protect, testSMSNotification);
router.post('/advisor', protect, getAdvisorAdvice);
router.get('/report/download', protect, downloadReport);

// Dynamic Device Management
router.post('/devices', protect, addSmartDevice);
router.delete('/devices/:name', protect, removeSmartDevice);

module.exports = router;
