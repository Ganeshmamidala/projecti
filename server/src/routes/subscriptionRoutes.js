const express = require('express');
const {
  listSubscriptions,
  getSummary,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  updateSubscriptionStatus,
  renewSubscription,
  deleteSubscription,
} = require('../controllers/subscriptionController');
const { asyncHandler } = require('../middleware/errorHandler');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.get('/summary', asyncHandler(getSummary));

router.route('/').get(asyncHandler(listSubscriptions)).post(asyncHandler(createSubscription));

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(asyncHandler(getSubscriptionById))
  .put(asyncHandler(updateSubscription))
  .delete(asyncHandler(deleteSubscription));

router.patch('/:id/status', validateObjectId('id'), asyncHandler(updateSubscriptionStatus));
router.post('/:id/renew', validateObjectId('id'), asyncHandler(renewSubscription));

module.exports = router;
