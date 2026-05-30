const express = require('express');
const router = express.Router();
const {
  addBillHistory,
  getBillHistory,
  getBillStats,
  updateBillHistory,
  deleteBillHistory
} = require('../controllers/historyController');
const { protect } = require('../middleware/auth');

router.post('/', protect, addBillHistory);
router.get('/', protect, getBillHistory);
router.get('/stats', protect, getBillStats);
router.put('/:id', protect, updateBillHistory);
router.delete('/:id', protect, deleteBillHistory);

module.exports = router;

