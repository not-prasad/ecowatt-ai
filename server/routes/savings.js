const express = require('express');
const router = express.Router();
const { getSavingsSuggestions, calculateSavings } = require('../controllers/savingsController');
const { protect } = require('../middleware/auth');

router.get('/suggestions', protect, getSavingsSuggestions);
router.post('/calculate', protect, calculateSavings);

module.exports = router;

