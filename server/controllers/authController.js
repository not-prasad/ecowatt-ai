const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password, address, phone, tariffRate } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      address,
      phone,
      tariffRate: tariffRate || 0.12
    });

    if (user) {
      res.status(201).json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          address: user.address,
          phone: user.phone,
          tariffRate: user.tariffRate,
          token: generateToken(user._id)
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid user data'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        address: user.address,
        phone: user.phone,
        tariffRate: user.tariffRate,
        averageMonthlyConsumption: user.averageMonthlyConsumption,
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const fieldsToUpdate = {
      name: req.body.name,
      address: req.body.address,
      phone: req.body.phone,
      tariffRate: req.body.tariffRate,
      averageMonthlyConsumption: req.body.averageMonthlyConsumption
    };

    const user = await User.findByIdAndUpdate(
      req.user._id,
      fieldsToUpdate,
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// State/City to tariff rates database (residential average rate in INR/unit or unit currency)
const tariffDatabase = {
  'maharashtra': 8.50,
  'mumbai': 9.20,
  'pune': 8.20,
  'delhi': 5.50,
  'new delhi': 5.50,
  'karnataka': 7.50,
  'bengaluru': 7.80,
  'bangalore': 7.80,
  'tamil nadu': 6.50,
  'chennai': 6.80,
  'telangana': 7.00,
  'hyderabad': 7.20,
  'andhra pradesh': 6.80,
  'gujarat': 6.00,
  'ahmedabad': 6.20,
  'west bengal': 7.20,
  'kolkata': 7.50,
  'uttar pradesh': 7.00,
  'noida': 7.20,
  'lucknow': 6.80,
  'rajasthan': 7.50,
  'jaipur': 7.60,
  'punjab': 6.50,
  'haryana': 6.25,
  'gurugram': 6.50,
  'gurgaon': 6.50,
  'madhya pradesh': 6.80,
  'bihar': 7.10,
  'odisha': 5.80,
  'assam': 6.90,
  'goa': 4.80,
  'himachal pradesh': 4.50,
  'uttarakhand': 5.20,
  'jammu and kashmir': 4.20,
  'jammu & kashmir': 4.25,
  'kerala': 6.50,
  'cochin': 6.60,
  'chandigarh': 5.10,
  'puducherry': 4.50
};

// @desc    Lookup tariff rate based on location
// @route   POST /api/auth/tariff-lookup
// @access  Public
exports.lookupTariff = async (req, res) => {
  try {
    const { state, city } = req.body;
    let searchString = '';
    
    if (city) searchString += city.toLowerCase() + ' ';
    if (state) searchString += state.toLowerCase();
    searchString = searchString.trim();

    if (!searchString) {
      return res.status(200).json({
        success: true,
        tariffRate: 8.00,
        region: 'Default'
      });
    }

    let matchedRate = 8.00;
    let matchedRegion = 'Default';

    // Match the longest/most specific keys first
    const sortedKeys = Object.keys(tariffDatabase).sort((a, b) => b.length - a.length);
    
    for (const key of sortedKeys) {
      if (searchString.includes(key)) {
        matchedRate = tariffDatabase[key];
        matchedRegion = key.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        break;
      }
    }

    res.status(200).json({
      success: true,
      tariffRate: matchedRate,
      region: matchedRegion
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Save FCM token for push notifications
// @route   POST /api/auth/fcm-token
// @access  Private
exports.saveFcmToken = async (req, res) => {
  try {
    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an FCM token'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { fcmToken },
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      message: 'FCM token saved successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
