const mongoose = require('mongoose');

const anomalyAlertSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['theft', 'overload', 'voltage_fluctuation', 'appliance_fault'],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  applianceName: {
    type: String
  },
  resolved: {
    type: Boolean,
    default: false
  },
  resolvedAt: {
    type: Date
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Index for query optimization
anomalyAlertSchema.index({ user: 1, resolved: 1, timestamp: -1 });

module.exports = mongoose.model('AnomalyAlert', anomalyAlertSchema);
