const BillHistory = require('../models/BillHistory');
const User = require('../models/User');

// @desc    Get savings suggestions
// @route   GET /api/savings/suggestions
// @access  Private
exports.getSavingsSuggestions = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const history = await BillHistory.find({ user: req.user._id })
      .sort({ year: -1, month: -1 })
      .limit(6);

    const suggestions = [];

    if (history.length === 0) {
      suggestions.push({
        type: 'info',
        title: 'Start Tracking',
        message: 'Add your bill history to get personalized savings suggestions',
        potentialSavings: 0
      });
      return res.status(200).json({
        success: true,
        data: suggestions
      });
    }

    // Calculate average consumption
    const avgConsumption = history.reduce((sum, bill) => sum + bill.consumption, 0) / history.length;
    const avgBill = history.reduce((sum, bill) => sum + bill.billAmount, 0) / history.length;

    // Suggestion 1: Peak hours usage
    if (history.some(bill => bill.usagePattern && bill.usagePattern.peakHours > bill.usagePattern.offPeakHours)) {
      const peakReduction = avgConsumption * 0.15; // 15% reduction potential
      suggestions.push({
        type: 'peak_hours',
        title: 'Reduce Peak Hours Usage',
        message: 'Shift 15% of your peak hours usage to off-peak hours',
        potentialSavings: peakReduction * (user.tariffRate || 0.12),
        action: 'Use appliances during off-peak hours (night/early morning)'
      });
    }

    // Suggestion 2: Energy-efficient appliances
    suggestions.push({
      type: 'appliances',
      title: 'Upgrade to Energy-Efficient Appliances',
      message: 'Replace old appliances with Energy Star rated ones',
      potentialSavings: avgBill * 0.20, // 20% savings potential
      action: 'Consider upgrading to Energy Star appliances'
    });

    // Suggestion 3: Smart thermostat
    suggestions.push({
      type: 'thermostat',
      title: 'Install Smart Thermostat',
      message: 'Optimize heating and cooling with a smart thermostat',
      potentialSavings: avgBill * 0.10, // 10% savings potential
      action: 'Install and program a smart thermostat'
    });

    // Suggestion 4: LED lighting
    suggestions.push({
      type: 'lighting',
      title: 'Switch to LED Bulbs',
      message: 'Replace incandescent bulbs with LED bulbs',
      potentialSavings: avgBill * 0.05, // 5% savings potential
      action: 'Replace all bulbs with LED equivalents'
    });

    // Suggestion 5: Insulation
    if (history.some(bill => bill.weatherData && bill.weatherData.averageTemperature < 20)) {
      suggestions.push({
        type: 'insulation',
        title: 'Improve Home Insulation',
        message: 'Better insulation can reduce heating costs',
        potentialSavings: avgBill * 0.15, // 15% savings potential
        action: 'Check and improve home insulation'
      });
    }

    // Sort by potential savings
    suggestions.sort((a, b) => b.potentialSavings - a.potentialSavings);

    res.status(200).json({
      success: true,
      data: {
        suggestions: suggestions,
        totalPotentialSavings: suggestions.reduce((sum, s) => sum + s.potentialSavings, 0),
        averageBill: avgBill,
        averageConsumption: avgConsumption
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Calculate potential savings
// @route   POST /api/savings/calculate
// @access  Private
exports.calculateSavings = async (req, res) => {
  try {
    const { currentConsumption, proposedChanges } = req.body;
    const user = await User.findById(req.user._id);

    if (!currentConsumption) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current consumption'
      });
    }

    let totalSavings = 0;
    const savingsBreakdown = [];

    // Calculate savings for each proposed change
    if (proposedChanges) {
      proposedChanges.forEach(change => {
        let savings = 0;
        switch (change.type) {
          case 'reduce_consumption':
            savings = (currentConsumption * change.percentage / 100) * (user.tariffRate || 0.12);
            break;
          case 'off_peak_shift':
            savings = (currentConsumption * 0.15) * (user.tariffRate || 0.12) * 0.2; // 20% rate difference
            break;
          case 'appliance_upgrade':
            savings = currentConsumption * 0.20 * (user.tariffRate || 0.12);
            break;
          default:
            savings = currentConsumption * 0.10 * (user.tariffRate || 0.12);
        }
        totalSavings += savings;
        savingsBreakdown.push({
          type: change.type,
          description: change.description,
          savings: savings
        });
      });
    }

    res.status(200).json({
      success: true,
      data: {
        currentMonthlyCost: currentConsumption * (user.tariffRate || 0.12),
        potentialMonthlySavings: totalSavings,
        potentialAnnualSavings: totalSavings * 12,
        savingsBreakdown: savingsBreakdown
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

