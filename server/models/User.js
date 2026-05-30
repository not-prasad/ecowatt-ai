const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please add a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false
  },
  address: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true,
    match: [/^[0-9]{10}$/, 'Please add a valid 10-digit phone number']
  },
  averageMonthlyConsumption: {
    type: Number,
    default: 0
  },
  tariffRate: {
    type: Number,
    default: 8 // Default tariff rate per kWh (INR)
  },
  fcmToken: {
    type: String,
    default: null
  },
  smartDevices: {
    type: [{
      name: { type: String, required: true },
      basePower: { type: Number, required: true }, // in Watts
      variance: { type: Number, default: 20 },
      threshold: { type: Number, required: true }, // Max limit in Watts
      state: { type: Boolean, default: false }
    }],
    default: [
      { name: 'Air Conditioner', basePower: 1200, variance: 100, threshold: 1500, state: true },
      { name: 'Refrigerator', basePower: 250, variance: 20, threshold: 400, state: true },
      { name: 'Geyser', basePower: 2000, variance: 50, threshold: 2500, state: false },
      { name: 'Smart TV & Lights', basePower: 150, variance: 15, threshold: 250, state: true }
    ]
  }
}, {
  timestamps: true
});

// Encrypt password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

