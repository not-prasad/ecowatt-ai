const BillHistory = require('../models/BillHistory');

// @desc    Add bill history
// @route   POST /api/history
// @access  Private
exports.addBillHistory = async (req, res) => {
  try {
    const { month, year, consumption, billAmount, weatherData, usagePattern } = req.body;

    const billHistory = await BillHistory.findOneAndUpdate(
      { user: req.user._id, month, year },
      {
        $set: {
          consumption,
          billAmount,
          weatherData,
          usagePattern
        }
      },
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      data: billHistory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user bill history
// @route   GET /api/history
// @access  Private
exports.getBillHistory = async (req, res) => {
  try {
    const { year, limit = 12 } = req.query;
    
    let query = { user: req.user._id };
    if (year) {
      query.year = parseInt(year);
    }

    const history = await BillHistory.find(query)
      .sort({ year: -1, month: -1 })
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get bill statistics
// @route   GET /api/history/stats
// @access  Private
exports.getBillStats = async (req, res) => {
  try {
    const history = await BillHistory.find({ user: req.user._id })
      .sort({ year: -1, month: -1 })
      .limit(12);

    if (history.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          averageBill: 0,
          averageConsumption: 0,
          totalBills: 0,
          highestBill: 0,
          lowestBill: 0
        }
      });
    }

    const totalBill = history.reduce((sum, bill) => sum + bill.billAmount, 0);
    const totalConsumption = history.reduce((sum, bill) => sum + bill.consumption, 0);
    const bills = history.map(bill => bill.billAmount);

    res.status(200).json({
      success: true,
      data: {
        averageBill: totalBill / history.length,
        averageConsumption: totalConsumption / history.length,
        totalBills: history.length,
        highestBill: Math.max(...bills),
        lowestBill: Math.min(...bills),
        history: history
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update bill history
// @route   PUT /api/history/:id
// @access  Private
exports.updateBillHistory = async (req, res) => {
  try {
    let billHistory = await BillHistory.findById(req.params.id);

    if (!billHistory) {
      return res.status(404).json({
        success: false,
        message: 'Bill history not found'
      });
    }

    // Make sure user owns the bill
    if (billHistory.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized'
      });
    }

    billHistory = await BillHistory.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: billHistory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete bill history
// @route   DELETE /api/history/:id
// @access  Private
exports.deleteBillHistory = async (req, res) => {
  try {
    const billHistory = await BillHistory.findById(req.params.id);

    if (!billHistory) {
      return res.status(404).json({
        success: false,
        message: 'Bill history not found'
      });
    }

    // Make sure user owns the bill
    if (billHistory.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized'
      });
    }

    await billHistory.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

