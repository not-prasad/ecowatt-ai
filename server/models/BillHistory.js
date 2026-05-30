const mongoose = require('mongoose');

const billHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  month: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  consumption: {
    type: Number,
    required: true // in kWh
  },
  billAmount: {
    type: Number,
    required: true
  },
  predictedAmount: {
    type: Number
  },
  predictionAccuracy: {
    type: Number // percentage
  },
  weatherData: {
    averageTemperature: Number,
    averageHumidity: Number
  },
  usagePattern: {
    peakHours: Number,
    offPeakHours: Number
  }
}, {
  timestamps: true
});

// Index for efficient queries
billHistorySchema.index({ user: 1, year: -1, month: -1 });

module.exports = mongoose.model('BillHistory', billHistorySchema);

