const Subscription = require('../models/Subscription');
const RenewalLog = require('../models/RenewalLog');
const BudgetSetting = require('../models/BudgetSetting');
const AppError = require('../utils/AppError');
const {
  CATEGORIES,
  STATUSES,
  BILLING_CYCLES,
  roundCurrency,
  toMonthlyAmount,
  toYearlyAmount,
  advanceRenewalDate,
  daysUntil,
} = require('../utils/billingUtils');

const ALLOWED_FIELDS = [
  'name',
  'provider',
  'category',
  'amount',
  'currency',
  'billingCycle',
  'nextRenewalDate',
  'status',
  'reminderDays',
  'autoRenew',
  'websiteUrl',
  'notes',
];

function pickAllowedFields(body) {
  const payload = {};
  for (const field of ALLOWED_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

/**
 * Ensure a default BudgetSetting document exists and return it.
 */
async function getOrCreateBudgetSetting() {
  let setting = await BudgetSetting.findOne({ key: 'default' });
  if (!setting) {
    setting = await BudgetSetting.create({ key: 'default' });
  }
  return setting;
}

/**
 * GET /api/subscriptions
 * Supports filtering by search, category, status, billingCycle, and sorting.
 */
async function listSubscriptions(req, res) {
  const { search, category, status, billingCycle, sortBy = 'nextRenewalDate', order = 'asc' } =
    req.query;

  const filter = {};

  if (category && category !== 'all') {
    if (!CATEGORIES.includes(category)) {
      throw new AppError(`Invalid category filter: ${category}`, 400);
    }
    filter.category = category;
  }

  if (status && status !== 'all') {
    if (!STATUSES.includes(status)) {
      throw new AppError(`Invalid status filter: ${status}`, 400);
    }
    filter.status = status;
  }

  if (billingCycle && billingCycle !== 'all') {
    if (!BILLING_CYCLES.includes(billingCycle)) {
      throw new AppError(`Invalid billingCycle filter: ${billingCycle}`, 400);
    }
    filter.billingCycle = billingCycle;
  }

  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { provider: regex }, { notes: regex }];
  }

  const sortOrder = order === 'desc' ? -1 : 1;
  const dbSortField =
    sortBy === 'name' || sortBy === 'amount' || sortBy === 'createdAt'
      ? sortBy
      : 'nextRenewalDate';

  let items = await Subscription.find(filter).sort({ [dbSortField]: sortOrder, _id: 1 });

  // Monthly equivalent depends on billingCycle, so sort in memory when requested
  if (sortBy === 'monthlyEquivalent') {
    items = items.sort((a, b) => {
      const diff = a.monthlyEquivalent - b.monthlyEquivalent;
      return sortOrder * diff;
    });
  }

  res.json({
    success: true,
    count: items.length,
    data: items,
  });
}

/**
 * GET /api/subscriptions/summary
 * Computes normalized monthly/annual spend, upcoming renewals, category breakdown, and budget usage.
 */
async function getSummary(_req, res) {
  const [subscriptions, budgetSetting, recentRenewals] = await Promise.all([
    Subscription.find({}).sort({ nextRenewalDate: 1 }),
    getOrCreateBudgetSetting(),
    RenewalLog.find({}).sort({ renewedAt: -1 }).limit(8),
  ]);

  let activeMonthlySpend = 0;
  let pausedMonthlySpend = 0;
  let activeCount = 0;
  let pausedCount = 0;
  let cancelledCount = 0;
  let overdueCount = 0;
  let dueWithin7DaysCount = 0;
  let dueWithin30DaysCount = 0;

  const categoryTotals = {};
  const upcomingRenewals = [];

  for (const sub of subscriptions) {
    const monthly = toMonthlyAmount(sub.amount, sub.billingCycle);

    if (sub.status === 'active') {
      activeCount += 1;
      activeMonthlySpend += monthly;

      categoryTotals[sub.category] = (categoryTotals[sub.category] || 0) + monthly;

      const days = daysUntil(sub.nextRenewalDate);
      if (days < 0) {
        overdueCount += 1;
      }
      if (days >= 0 && days <= 7) {
        dueWithin7DaysCount += 1;
      }
      if (days <= 30) {
        if (days >= 0) {
          dueWithin30DaysCount += 1;
        }
        upcomingRenewals.push({
          _id: sub._id,
          name: sub.name,
          provider: sub.provider,
          category: sub.category,
          amount: sub.amount,
          currency: sub.currency,
          billingCycle: sub.billingCycle,
          nextRenewalDate: sub.nextRenewalDate,
          daysUntilRenewal: days,
          autoRenew: sub.autoRenew,
        });
      }
    } else if (sub.status === 'paused') {
      pausedCount += 1;
      pausedMonthlySpend += monthly;
    } else if (sub.status === 'cancelled') {
      cancelledCount += 1;
    }
  }

  activeMonthlySpend = roundCurrency(activeMonthlySpend);
  pausedMonthlySpend = roundCurrency(pausedMonthlySpend);
  const projectedAnnualSpend = roundCurrency(activeMonthlySpend * 12);

  const categoryBreakdown = Object.entries(categoryTotals)
    .map(([category, monthlySpend]) => {
      const rounded = roundCurrency(monthlySpend);
      const sharePercent =
        activeMonthlySpend > 0 ? roundCurrency((rounded / activeMonthlySpend) * 100) : 0;
      return {
        category,
        monthlySpend: rounded,
        yearlySpend: roundCurrency(rounded * 12),
        sharePercent,
      };
    })
    .sort((a, b) => b.monthlySpend - a.monthlySpend);

  const budgetUtilizationPercent =
    budgetSetting.monthlyBudget > 0
      ? roundCurrency((activeMonthlySpend / budgetSetting.monthlyBudget) * 100)
      : 0;

  const budgetStatus =
    budgetUtilizationPercent > 100
      ? 'over'
      : budgetUtilizationPercent >= budgetSetting.alertThresholdPercent
        ? 'warning'
        : 'healthy';

  res.json({
    success: true,
    data: {
      totals: {
        totalSubscriptions: subscriptions.length,
        activeCount,
        pausedCount,
        cancelledCount,
        activeMonthlySpend,
        projectedAnnualSpend,
        pausedMonthlySpend,
        overdueCount,
        dueWithin7DaysCount,
        dueWithin30DaysCount,
      },
      budget: {
        monthlyBudget: budgetSetting.monthlyBudget,
        currency: budgetSetting.currency,
        alertThresholdPercent: budgetSetting.alertThresholdPercent,
        utilizationPercent: budgetUtilizationPercent,
        remainingBudget: roundCurrency(budgetSetting.monthlyBudget - activeMonthlySpend),
        status: budgetStatus,
      },
      categoryBreakdown,
      upcomingRenewals: upcomingRenewals.slice(0, 8),
      recentRenewals,
    },
  });
}

/**
 * GET /api/subscriptions/:id
 */
async function getSubscriptionById(req, res) {
  const subscription = await Subscription.findById(req.params.id);
  if (!subscription) {
    throw new AppError('Subscription not found', 404);
  }

  const renewalHistory = await RenewalLog.find({ subscriptionId: subscription._id })
    .sort({ renewedAt: -1 })
    .limit(20);

  res.json({
    success: true,
    data: {
      subscription,
      renewalHistory,
    },
  });
}

/**
 * POST /api/subscriptions
 */
async function createSubscription(req, res) {
  const payload = pickAllowedFields(req.body);

  if (payload.amount !== undefined) {
    payload.amount = Number(payload.amount);
  }

  const created = await Subscription.create(payload);

  res.status(201).json({
    success: true,
    data: created,
  });
}

/**
 * PUT /api/subscriptions/:id
 */
async function updateSubscription(req, res) {
  const payload = pickAllowedFields(req.body);
  if (Object.keys(payload).length === 0) {
    throw new AppError('No valid fields provided for update', 400);
  }

  if (payload.amount !== undefined) {
    payload.amount = Number(payload.amount);
  }

  const updated = await Subscription.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  });

  if (!updated) {
    throw new AppError('Subscription not found', 404);
  }

  res.json({
    success: true,
    data: updated,
  });
}

/**
 * PATCH /api/subscriptions/:id/status
 * Updates subscription status (active | paused | cancelled).
 */
async function updateSubscriptionStatus(req, res) {
  const { status } = req.body;
  if (!STATUSES.includes(status)) {
    throw new AppError(`Status must be one of: ${STATUSES.join(', ')}`, 400);
  }

  const subscription = await Subscription.findById(req.params.id);
  if (!subscription) {
    throw new AppError('Subscription not found', 404);
  }

  subscription.status = status;
  await subscription.save();

  res.json({
    success: true,
    data: subscription,
  });
}

/**
 * POST /api/subscriptions/:id/renew
 * Advances nextRenewalDate by one billing cycle and logs the renewal event.
 */
async function renewSubscription(req, res) {
  const subscription = await Subscription.findById(req.params.id);
  if (!subscription) {
    throw new AppError('Subscription not found', 404);
  }

  if (subscription.status !== 'active') {
    throw new AppError(
      `Only active subscriptions can be renewed (current status: ${subscription.status})`,
      400
    );
  }

  const previousRenewalDate = new Date(subscription.nextRenewalDate);
  const newRenewalDate = advanceRenewalDate(previousRenewalDate, subscription.billingCycle);

  subscription.nextRenewalDate = newRenewalDate;
  await subscription.save();

  const note =
    req.body && typeof req.body.note === 'string' && req.body.note.trim()
      ? req.body.note.trim().slice(0, 250)
      : 'Marked as renewed';

  const renewalLog = await RenewalLog.create({
    subscriptionId: subscription._id,
    subscriptionName: subscription.name,
    amount: subscription.amount,
    currency: subscription.currency,
    billingCycle: subscription.billingCycle,
    previousRenewalDate,
    newRenewalDate,
    note,
  });

  res.json({
    success: true,
    data: {
      subscription,
      renewalLog,
    },
  });
}

/**
 * DELETE /api/subscriptions/:id
 * Deletes a subscription and cleans up its renewal logs.
 */
async function deleteSubscription(req, res) {
  const deleted = await Subscription.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Subscription not found', 404);
  }

  await RenewalLog.deleteMany({ subscriptionId: deleted._id });

  res.json({
    success: true,
    data: {
      id: deleted._id,
      message: 'Subscription deleted successfully',
    },
  });
}

module.exports = {
  listSubscriptions,
  getSummary,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  updateSubscriptionStatus,
  renewSubscription,
  deleteSubscription,
};
