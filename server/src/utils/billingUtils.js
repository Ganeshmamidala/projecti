const BILLING_CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];
const CATEGORIES = [
  'Cloud & Dev',
  'Productivity',
  'Entertainment',
  'Utilities',
  'Design & Media',
  'Other',
];
const STATUSES = ['active', 'paused', 'cancelled'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'];

const MONTHLY_FACTORS = {
  weekly: 52 / 12,
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
};

/**
 * Round a currency number to 2 decimal places.
 */
function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Convert an amount and billing cycle into its monthly equivalent cost.
 */
function toMonthlyAmount(amount, billingCycle) {
  const factor = MONTHLY_FACTORS[billingCycle];
  if (!factor) {
    throw new Error(`Unsupported billing cycle: ${billingCycle}`);
  }
  return roundCurrency(Number(amount) * factor);
}

/**
 * Convert an amount and billing cycle into its annualized cost.
 */
function toYearlyAmount(amount, billingCycle) {
  return roundCurrency(toMonthlyAmount(amount, billingCycle) * 12);
}

/**
 * Advance a UTC date by one billing cycle, clamping end-of-month dates (e.g. Jan 31 -> Feb 28).
 */
function advanceRenewalDate(dateInput, billingCycle) {
  const source = new Date(dateInput);
  if (Number.isNaN(source.getTime())) {
    throw new Error('Invalid renewal date');
  }

  const year = source.getUTCFullYear();
  const month = source.getUTCMonth();
  const day = source.getUTCDate();

  if (billingCycle === 'weekly') {
    return new Date(Date.UTC(year, month, day + 7));
  }

  const monthsToAdd =
    billingCycle === 'monthly'
      ? 1
      : billingCycle === 'quarterly'
        ? 3
        : billingCycle === 'yearly'
          ? 12
          : null;

  if (monthsToAdd === null) {
    throw new Error(`Unsupported billing cycle: ${billingCycle}`);
  }

  const targetMonthIndex = month + monthsToAdd;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInTargetMonth = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0)
  ).getUTCDate();

  return new Date(
    Date.UTC(targetYear, normalizedMonth, Math.min(day, maxDayInTargetMonth))
  );
}

/**
 * Compute whole days from today (UTC midnight) to the target date.
 */
function daysUntil(dateInput, now = new Date()) {
  const target = new Date(dateInput);
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const targetUtc = Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    target.getUTCDate()
  );
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

module.exports = {
  BILLING_CYCLES,
  CATEGORIES,
  STATUSES,
  CURRENCIES,
  roundCurrency,
  toMonthlyAmount,
  toYearlyAmount,
  advanceRenewalDate,
  daysUntil,
};
