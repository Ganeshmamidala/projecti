const mongoose = require('mongoose');
const { BILLING_CYCLES, CURRENCIES } = require('../utils/billingUtils');

const renewalLogSchema = new mongoose.Schema(
  {
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      required: true,
      index: true,
    },
    subscriptionName: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    currency: {
      type: String,
      enum: CURRENCIES,
      default: 'USD',
    },
    billingCycle: {
      type: String,
      enum: BILLING_CYCLES,
      required: true,
    },
    previousRenewalDate: {
      type: Date,
      required: true,
    },
    newRenewalDate: {
      type: Date,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
      default: 'Marked as renewed',
    },
  },
  {
    timestamps: { createdAt: 'renewedAt', updatedAt: false },
  }
);

module.exports = mongoose.model('RenewalLog', renewalLogSchema);
