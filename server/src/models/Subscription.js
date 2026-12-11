const mongoose = require('mongoose');
const {
  BILLING_CYCLES,
  CATEGORIES,
  STATUSES,
  CURRENCIES,
  toMonthlyAmount,
  toYearlyAmount,
} = require('../utils/billingUtils');

const subscriptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    provider: {
      type: String,
      required: [true, 'Provider / vendor is required'],
      trim: true,
      minlength: [2, 'Provider must be at least 2 characters'],
      maxlength: [80, 'Provider cannot exceed 80 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
      default: 'Other',
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [1000000, 'Amount cannot exceed 1,000,000'],
    },
    currency: {
      type: String,
      enum: {
        values: CURRENCIES,
        message: `Currency must be one of: ${CURRENCIES.join(', ')}`,
      },
      default: 'USD',
      uppercase: true,
      trim: true,
    },
    billingCycle: {
      type: String,
      required: [true, 'Billing cycle is required'],
      enum: {
        values: BILLING_CYCLES,
        message: `Billing cycle must be one of: ${BILLING_CYCLES.join(', ')}`,
      },
      default: 'monthly',
    },
    nextRenewalDate: {
      type: Date,
      required: [true, 'Next renewal date is required'],
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: `Status must be one of: ${STATUSES.join(', ')}`,
      },
      default: 'active',
    },
    reminderDays: {
      type: Number,
      min: [0, 'Reminder days cannot be negative'],
      max: [90, 'Reminder days cannot exceed 90'],
      default: 7,
    },
    autoRenew: {
      type: Boolean,
      default: true,
    },
    websiteUrl: {
      type: String,
      trim: true,
      maxlength: [250, 'Website URL cannot exceed 250 characters'],
      validate: {
        validator(value) {
          if (!value) return true;
          return /^https?:\/\/.+/i.test(value);
        },
        message: 'Website URL must start with http:// or https://',
      },
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

subscriptionSchema.index({ status: 1, nextRenewalDate: 1 });
subscriptionSchema.index({ category: 1 });

subscriptionSchema.virtual('monthlyEquivalent').get(function getMonthly() {
  return toMonthlyAmount(this.amount, this.billingCycle);
});

subscriptionSchema.virtual('yearlyEquivalent').get(function getYearly() {
  return toYearlyAmount(this.amount, this.billingCycle);
});

module.exports = mongoose.model('Subscription', subscriptionSchema);
