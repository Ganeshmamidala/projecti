require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Subscription = require('../models/Subscription');
const RenewalLog = require('../models/RenewalLog');
const BudgetSetting = require('../models/BudgetSetting');

function daysFromToday(days) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
}

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  await Promise.all([
    Subscription.deleteMany({}),
    RenewalLog.deleteMany({}),
    BudgetSetting.deleteMany({}),
  ]);

  await BudgetSetting.create({
    key: 'default',
    monthlyBudget: 180,
    currency: 'USD',
    alertThresholdPercent: 80,
  });

  const sampleSubscriptions = await Subscription.insertMany([
    {
      name: 'GitHub Copilot Pro',
      provider: 'GitHub',
      category: 'Cloud & Dev',
      amount: 10,
      currency: 'USD',
      billingCycle: 'monthly',
      nextRenewalDate: daysFromToday(4),
      status: 'active',
      reminderDays: 5,
      autoRenew: true,
      websiteUrl: 'https://github.com/settings/billing',
      notes: 'AI coding assistant for personal & open-source repos.',
    },
    {
      name: 'MongoDB Atlas M10',
      provider: 'MongoDB Inc.',
      category: 'Cloud & Dev',
      amount: 57,
      currency: 'USD',
      billingCycle: 'monthly',
      nextRenewalDate: daysFromToday(11),
      status: 'active',
      reminderDays: 7,
      autoRenew: true,
      websiteUrl: 'https://cloud.mongodb.com',
      notes: 'Staging cluster for side projects.',
    },
    {
      name: 'Notion Plus',
      provider: 'Notion Labs',
      category: 'Productivity',
      amount: 96,
      currency: 'USD',
      billingCycle: 'yearly',
      nextRenewalDate: daysFromToday(22),
      status: 'active',
      reminderDays: 14,
      autoRenew: true,
      websiteUrl: 'https://www.notion.so',
      notes: 'Annual workspace plan (equivalent to $8/mo).',
    },
    {
      name: 'Figma Professional',
      provider: 'Figma',
      category: 'Design & Media',
      amount: 15,
      currency: 'USD',
      billingCycle: 'monthly',
      nextRenewalDate: daysFromToday(-2),
      status: 'active',
      reminderDays: 3,
      autoRenew: false,
      websiteUrl: 'https://www.figma.com',
      notes: 'Overdue check — confirm if still needed for Q2.',
    },
    {
      name: 'Spotify Duo',
      provider: 'Spotify',
      category: 'Entertainment',
      amount: 16.99,
      currency: 'USD',
      billingCycle: 'monthly',
      nextRenewalDate: daysFromToday(16),
      status: 'active',
      reminderDays: 5,
      autoRenew: true,
      websiteUrl: 'https://www.spotify.com',
      notes: 'Shared music streaming.',
    },
    {
      name: 'Cloudflare Pro',
      provider: 'Cloudflare',
      category: 'Utilities',
      amount: 60,
      currency: 'USD',
      billingCycle: 'quarterly',
      nextRenewalDate: daysFromToday(38),
      status: 'paused',
      reminderDays: 7,
      autoRenew: false,
      websiteUrl: 'https://dash.cloudflare.com',
      notes: 'Paused while migrating marketing domain.',
    },
    {
      name: 'Linear Basic',
      provider: 'Linear',
      category: 'Productivity',
      amount: 8,
      currency: 'USD',
      billingCycle: 'monthly',
      nextRenewalDate: daysFromToday(28),
      status: 'cancelled',
      reminderDays: 7,
      autoRenew: false,
      websiteUrl: 'https://linear.app',
      notes: 'Migrated sprint tracking to internal board.',
    },
  ]);

  await RenewalLog.create({
    subscriptionId: sampleSubscriptions[0]._id,
    subscriptionName: sampleSubscriptions[0].name,
    amount: sampleSubscriptions[0].amount,
    currency: sampleSubscriptions[0].currency,
    billingCycle: sampleSubscriptions[0].billingCycle,
    previousRenewalDate: daysFromToday(-26),
    newRenewalDate: sampleSubscriptions[0].nextRenewalDate,
    note: 'Initial seeded renewal cycle',
  });

  console.log(`Seeded ${sampleSubscriptions.length} subscriptions and default budget settings.`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
