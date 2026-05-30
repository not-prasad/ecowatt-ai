const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  voltage: {
    type: Number,
    required: true
  },
  current: {
    type: Number,
    required: true
  },
  activePower: {
    type: Number,
    required: true
  },
  powerFactor: {
    type: Number,
    required: true
  },
  frequency: {
    type: Number,
    required: true
  },
  cumulativeEnergy: {
    type: Number,
    required: true
  },
  // Tracks individual appliances connected to our smart meter relays
  appliances: [{
    name: {
      type: String,
      required: true
    },
    state: {
      type: Boolean,
      default: true // true = ON, false = OFF
    },
    powerDraw: {
      type: Number, // current draw in watts
      default: 0
    },
    threshold: {
      type: Number, // max allowed limit in watts
      default: 1000
    }
  }],
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Index for query optimization
telemetrySchema.index({ user: 1, timestamp: -1 });

module.exports = mongoose.model('Telemetry', telemetrySchema);
