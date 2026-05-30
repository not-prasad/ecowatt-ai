const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  predictionType: {
    type: String,
    enum: ['monthly', 'event'],
    required: true
  },
  inputData: {
    // For monthly prediction
    month: String,
    year: Number,
    expectedConsumption: Number,
    weatherForecast: {
      averageTemperature: Number,
      averageHumidity: Number
    },
    // For event prediction
    eventName: String,
    eventDuration: Number, // in hours
    appliances: [{
      name: String,
      powerRating: Number, // in watts
      quantity: Number,
      usageHours: Number
    }]
  },
  predictedAmount: {
    type: Number,
    required: true
  },
  predictedConsumption: {
    type: Number // in kWh
  },
  confidence: {
    type: Number // percentage
  },
  modelUsed: {
    type: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
predictionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Prediction', predictionSchema);

