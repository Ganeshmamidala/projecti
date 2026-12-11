const BudgetSetting = require('../models/BudgetSetting');
const AppError = require('../utils/AppError');

/**
 * GET /api/settings/budget
 */
async function getBudgetSettings(_req, res) {
  let setting = await BudgetSetting.findOne({ key: 'default' });
  if (!setting) {
    setting = await BudgetSetting.create({ key: 'default' });
  }

  res.json({
    success: true,
    data: setting,
  });
}

/**
 * PUT /api/settings/budget
 */
async function updateBudgetSettings(req, res) {
  const { monthlyBudget, currency, alertThresholdPercent } = req.body;
  const updates = {};

  if (monthlyBudget !== undefined) {
    const parsed = Number(monthlyBudget);
    if (Number.isNaN(parsed)) {
      throw new AppError('monthlyBudget must be a valid number', 400);
    }
    updates.monthlyBudget = parsed;
  }

  if (currency !== undefined) {
    updates.currency = currency;
  }

  if (alertThresholdPercent !== undefined) {
    const parsed = Number(alertThresholdPercent);
    if (Number.isNaN(parsed)) {
      throw new AppError('alertThresholdPercent must be a valid number', 400);
    }
    updates.alertThresholdPercent = parsed;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid budget settings provided', 400);
  }

  const updated = await BudgetSetting.findOneAndUpdate(
    { key: 'default' },
    { $set: updates },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.json({
    success: true,
    data: updated,
  });
}

module.exports = {
  getBudgetSettings,
  updateBudgetSettings,
};
