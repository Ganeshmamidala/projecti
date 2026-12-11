const express = require('express');
const { getBudgetSettings, updateBudgetSettings } = require('../controllers/settingsController');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router
  .route('/budget')
  .get(asyncHandler(getBudgetSettings))
  .put(asyncHandler(updateBudgetSettings));

module.exports = router;
