const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

/**
 * Reject requests with malformed MongoDB ObjectIds before hitting controllers.
 */
function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName} format`, 400));
    }
    return next();
  };
}

module.exports = validateObjectId;
