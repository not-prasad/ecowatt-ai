const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// Placeholder for future bill-related routes
router.get('/', protect, (req, res) => {
  res.json({ message: 'Bills route' });
});

module.exports = router;

