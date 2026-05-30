const mongoose = require('mongoose');
require('dotenv').config({ path: './.env' });
const User = require('./models/User');
const AnomalyAlert = require('./models/AnomalyAlert');

async function checkUser() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/electricity-bill-prediction');
    console.log('Connected successfully!');

    const email = 'prasad@gmail.com';
    const user = await User.findOne({ email });

    if (!user) {
      console.log(`\n❌ User ${email} does not exist in the database!`);
      const allUsers = await User.find({}, 'name email');
      console.log('\nExisting users in database:', allUsers);
      return;
    }

    console.log(`\n✅ Found User: ${email}`);
    console.log('====================================');
    console.log('ID:', user._id);
    console.log('Name:', user.name);
    console.log('Phone:', user.phone || 'NOT SET');
    console.log('Address:', user.address || 'NOT SET');
    console.log('FCM Token:', user.fcmToken || 'NOT SET');
    console.log('Tariff Rate:', user.tariffRate);
    console.log('====================================');

    const alertsCount = await AnomalyAlert.countDocuments({ user: user._id });
    console.log(`Total Anomaly Alerts in DB for this user: ${alertsCount}`);

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB.');
  }
}

checkUser();
