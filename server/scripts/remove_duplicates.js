const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ecowatt', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(async () => {
  console.log('Connected to MongoDB');
  
  try {
    const BillHistory = require('../models/BillHistory');
    const records = await BillHistory.find().sort({ createdAt: 1 }); // Oldest first
    
    const uniqueKeys = new Set();
    let deletedCount = 0;
    
    for (const record of records) {
      const key = `${record.user}_${record.month}_${record.year}`;
      
      // If we already have a record for this user/month/year, we delete the older one
      // Wait, since we sorted by createdAt: 1, we will keep the first one and delete newer ones?
      // No, we want to KEEP the newest one, so we should process them in reverse, or just track and delete.
      // Let's reverse to process newest first.
    }

    const newestRecords = await BillHistory.find().sort({ createdAt: -1 }); // Newest first
    const seenKeys = new Set();
    
    for (const record of newestRecords) {
      const key = `${record.user}_${record.month}_${record.year}`;
      if (seenKeys.has(key)) {
        // It's an older duplicate, delete it
        await BillHistory.findByIdAndDelete(record._id);
        deletedCount++;
      } else {
        seenKeys.add(key);
      }
    }
    
    console.log(`Deleted ${deletedCount} duplicate bill records successfully.`);
    
  } catch (error) {
    console.error('Error cleaning up records:', error.message);
  } finally {
    mongoose.connection.close();
  }
}).catch(err => {
  console.error('Database connection error:', err);
});
