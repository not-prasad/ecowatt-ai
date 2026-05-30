const axios = require('axios');
const Prediction = require('../models/Prediction');
const BillHistory = require('../models/BillHistory');

// @desc    Predict monthly bill
// @route   POST /api/predictions/monthly
// @access  Private
exports.predictMonthly = async (req, res) => {
  try {
    const { month, year, expectedConsumption, weatherForecast } = req.body;
    const user = req.user;

    // Prepare data for ML engine
    const predictionData = {
      user_id: user._id.toString(),
      prediction_type: 'monthly',
      month: month || new Date().getMonth() + 1,
      year: year || new Date().getFullYear(),
      expected_consumption: expectedConsumption || user.averageMonthlyConsumption,
      tariff_rate: user.tariffRate || 8,
      weather_forecast: weatherForecast || {},
      historical_data: [] // Could fetch from BillHistory
    };

    // Call Python ML API
    try {
      const mlResponse = await axios.post(
        `${process.env.ML_ENGINE_URL}/predict/monthly`,
        predictionData,
        { timeout: 10000 }
      );

      const prediction = await Prediction.create({
        user: user._id,
        predictionType: 'monthly',
        inputData: {
          month: predictionData.month,
          year: predictionData.year,
          expectedConsumption: predictionData.expected_consumption,
          weatherForecast: predictionData.weather_forecast
        },
        predictedAmount: mlResponse.data.predicted_amount,
        predictedConsumption: mlResponse.data.predicted_consumption,
        confidence: mlResponse.data.confidence,
        modelUsed: mlResponse.data.model_used
      });

      res.status(200).json({
        success: true,
        data: {
          prediction: prediction,
          mlResponse: mlResponse.data
        }
      });
    } catch (mlError) {
      console.error('ML Engine Error:', mlError.message);
      
      // Fallback calculation if ML engine is unavailable
      const fallbackAmount = (expectedConsumption || user.averageMonthlyConsumption) * (user.tariffRate || 8);
      
      const prediction = await Prediction.create({
        user: user._id,
        predictionType: 'monthly',
        inputData: {
          month: predictionData.month,
          year: predictionData.year,
          expectedConsumption: predictionData.expected_consumption,
          weatherForecast: predictionData.weather_forecast
        },
        predictedAmount: fallbackAmount,
        predictedConsumption: expectedConsumption || user.averageMonthlyConsumption,
        confidence: 50,
        modelUsed: 'fallback'
      });

      res.status(200).json({
        success: true,
        data: {
          prediction: prediction,
          warning: 'ML engine unavailable, using fallback calculation'
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Predict event cost
// @route   POST /api/predictions/event
// @access  Private
exports.predictEvent = async (req, res) => {
  try {
    const { eventName, eventDuration, appliances } = req.body;
    const user = req.user;

    if (!appliances || appliances.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide appliances information'
      });
    }

    // Calculate total consumption
    let totalConsumption = 0;
    appliances.forEach(appliance => {
      const consumption = (appliance.powerRating * appliance.quantity * appliance.usageHours) / 1000; // Convert to kWh
      totalConsumption += consumption;
    });

    // Prepare data for ML engine
    const predictionData = {
      user_id: user._id.toString(),
      prediction_type: 'event',
      event_name: eventName,
      event_duration: eventDuration,
      appliances: appliances,
      total_consumption: totalConsumption,
      tariff_rate: user.tariffRate || 8
    };

    // Call Python ML API
    try {
      const mlResponse = await axios.post(
        `${process.env.ML_ENGINE_URL}/predict/event`,
        predictionData,
        { timeout: 10000 }
      );

      const prediction = await Prediction.create({
        user: user._id,
        predictionType: 'event',
        inputData: {
          eventName: eventName,
          eventDuration: eventDuration,
          appliances: appliances
        },
        predictedAmount: mlResponse.data.predicted_amount !== undefined ? mlResponse.data.predicted_amount : mlResponse.data.predicted_cost,
        predictedConsumption: totalConsumption,
        confidence: mlResponse.data.confidence,
        modelUsed: mlResponse.data.model_used
      });

      res.status(200).json({
        success: true,
        data: {
          prediction: prediction,
          mlResponse: mlResponse.data
        }
      });
    } catch (mlError) {
      console.error('ML Engine Error:', mlError.message);
      
      // Fallback calculation
      const fallbackAmount = totalConsumption * (user.tariffRate || 8);
      
      const prediction = await Prediction.create({
        user: user._id,
        predictionType: 'event',
        inputData: {
          eventName: eventName,
          eventDuration: eventDuration,
          appliances: appliances
        },
        predictedAmount: fallbackAmount,
        predictedConsumption: totalConsumption,
        confidence: 50,
        modelUsed: 'fallback'
      });

      res.status(200).json({
        success: true,
        data: {
          prediction: prediction,
          warning: 'ML engine unavailable, using fallback calculation'
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user predictions history
// @route   GET /api/predictions
// @access  Private
exports.getPredictions = async (req, res) => {
  try {
    const predictions = await Prediction.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: predictions.length,
      data: predictions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get live 24-hour predictive forecast
// @route   GET /api/predictions/forecast
// @access  Private
exports.getForecast = async (req, res) => {
  try {
    const Telemetry = require('../models/Telemetry');
    
    // Fetch last 24 logs
    const logs = await Telemetry.find({ user: req.user._id })
      .sort({ timestamp: -1 })
      .limit(24);

    let history = logs.map(log => log.activePower).reverse();

    // Pad if history is short to ensure model has enough data
    if (history.length < 12) {
      const defaults = [120, 150, 180, 200, 240, 220, 190, 170, 160, 180, 210, 190];
      history = [...defaults.slice(0, 12 - history.length), ...history];
    }

    // Call Python ML API
    try {
      const mlResponse = await axios.post(
        `${process.env.ML_ENGINE_URL}/predict/forecast`,
        {
          history: history,
          steps: 24
        },
        { timeout: 10000 }
      );

      res.status(200).json({
        success: true,
        data: {
          history: history,
          forecast: mlResponse.data.forecast,
          confidence: mlResponse.data.confidence,
          modelUsed: mlResponse.data.model_used,
          units: mlResponse.data.units
        }
      });
    } catch (mlError) {
      console.error('ML Engine Forecasting Error:', mlError.message);
      
      // Fallback prediction if ML engine is offline
      const lastVal = history[history.length - 1] || 150;
      const fallbackForecast = Array.from({ length: 24 }, (_, i) => {
        // Generate a synthetic load curve with peak hours around 6pm-10pm
        const hour = (new Date().getHours() + i) % 24;
        const multiplier = (hour >= 18 && hour <= 22) ? 1.6 : (hour >= 0 && hour <= 5) ? 0.7 : 1.0;
        return Math.round(lastVal * multiplier + (Math.random() - 0.5) * 35);
      });

      res.status(200).json({
        success: true,
        data: {
          history: history,
          forecast: fallbackForecast,
          confidence: 60,
          modelUsed: 'fallback_synthetic_grid',
          units: 'Watts (W)'
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


