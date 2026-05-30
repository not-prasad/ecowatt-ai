const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from the server directory
dotenv.config({ path: path.join(__dirname, '../.env') });

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ecowatt', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(async () => {
  console.log('Connected to MongoDB');
  
  try {
    const BillHistory = require('../models/BillHistory');
    
    // Find all records with negative consumption
    const badRecords = await BillHistory.find({ consumption: { $lt: 0 } });
    console.log(`Found ${badRecords.length} records with negative consumption.`);
    
    if (badRecords.length > 0) {
      const result = await BillHistory.deleteMany({ consumption: { $lt: 0 } });
      console.log(`Deleted ${result.deletedCount} corrupted records successfully.`);
    }
    
    // Also delete any predictions that might have been saved with negative consumption
    const Prediction = require('../models/Prediction');
    const badPredictions = await Prediction.find({ predictedConsumption: { $lt: 0 } });
    console.log(`Found ${badPredictions.length} predictions with negative consumption.`);
    
    if (badPredictions.length > 0) {
      const result2 = await Prediction.deleteMany({ predictedConsumption: { $lt: 0 } });
      console.log(`Deleted ${result2.deletedCount} corrupted predictions successfully.`);
    }
    
  } catch (error) {
    console.error('Error cleaning up records:', error.message);
  } finally {
    mongoose.connection.close();
  }
}).catch(err => {
  console.error('Database connection error:', err);
});
