const mongoose = require('mongoose');
const { CURRENCIES } = require('../utils/billingUtils');

const budgetSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
      immutable: true,
    },
    monthlyBudget: {
      type: Number,
      required: true,
      min: [1, 'Monthly budget must be at least 1'],
      max: [10000000, 'Monthly budget is too large'],
      default: 200,
    },
    currency: {
      type: String,
      enum: CURRENCIES,
      default: 'USD',
    },
    alertThresholdPercent: {
      type: Number,
      min: [10, 'Threshold must be at least 10%'],
      max: [100, 'Threshold cannot exceed 100%'],
      default: 80,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('BudgetSetting', budgetSettingSchema);
