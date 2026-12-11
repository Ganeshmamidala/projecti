process.env.NODE_ENV = 'test';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const createApp = require('../src/app');
const { connectDB } = require('../src/config/db');
const Subscription = require('../src/models/Subscription');
const RenewalLog = require('../src/models/RenewalLog');
const BudgetSetting = require('../src/models/BudgetSetting');

const TEST_DB_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/subsentry_test';

let app;

describe('SubSentry API integration tests', () => {
  before(async () => {
    await connectDB(TEST_DB_URI);
    app = createApp();
  });

  beforeEach(async () => {
    await Promise.all([
      Subscription.deleteMany({}),
      RenewalLog.deleteMany({}),
      BudgetSetting.deleteMany({}),
    ]);
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('returns health and metadata endpoints', async () => {
    const healthRes = await request(app).get('/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.success, true);
    assert.equal(healthRes.body.data.database, 'connected');

    const metaRes = await request(app).get('/api/meta');
    assert.equal(metaRes.status, 200);
    assert.ok(metaRes.body.data.categories.includes('Cloud & Dev'));
    assert.ok(metaRes.body.data.billingCycles.includes('yearly'));
  });

  it('creates a subscription and validates invalid payloads', async () => {
    const invalidRes = await request(app).post('/api/subscriptions').send({
      name: 'A',
      amount: -5,
      category: 'UnknownCategory',
      websiteUrl: 'not-a-url',
    });

    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.success, false);
    assert.equal(invalidRes.body.error.message, 'Validation failed');
    assert.ok(Array.isArray(invalidRes.body.error.details));

    const validRes = await request(app).post('/api/subscriptions').send({
      name: 'Vercel Pro',
      provider: 'Vercel',
      category: 'Cloud & Dev',
      amount: 20,
      currency: 'USD',
      billingCycle: 'monthly',
      nextRenewalDate: '2026-12-20T00:00:00.000Z',
      reminderDays: 5,
      autoRenew: true,
      websiteUrl: 'https://vercel.com',
      notes: 'Frontend hosting',
    });

    assert.equal(validRes.status, 201);
    assert.equal(validRes.body.success, true);
    assert.equal(validRes.body.data.name, 'Vercel Pro');
    assert.equal(validRes.body.data.monthlyEquivalent, 20);
    assert.equal(validRes.body.data.yearlyEquivalent, 240);
  });

  it('rejects malformed ObjectId and returns 404 for missing subscription', async () => {
    const badIdRes = await request(app).get('/api/subscriptions/not-an-object-id');
    assert.equal(badIdRes.status, 400);
    assert.match(badIdRes.body.error.message, /Invalid id format/);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await request(app).get(`/api/subscriptions/${missingId}`);
    assert.equal(notFoundRes.status, 404);
  });

  it('supports filtering, sorting, status transitions, renewal logging, and cascade delete', async () => {
    const subA = await Subscription.create({
      name: 'Notion Plus',
      provider: 'Notion',
      category: 'Productivity',
      amount: 120,
      billingCycle: 'yearly',
      nextRenewalDate: '2026-12-18T00:00:00.000Z',
      status: 'active',
    });

    await Subscription.create({
      name: 'AWS Lightsail',
      provider: 'Amazon',
      category: 'Cloud & Dev',
      amount: 24,
      billingCycle: 'monthly',
      nextRenewalDate: '2026-12-25T00:00:00.000Z',
      status: 'active',
    });

    const filteredRes = await request(app)
      .get('/api/subscriptions')
      .query({ category: 'Productivity', search: 'Notion' });
    assert.equal(filteredRes.status, 200);
    assert.equal(filteredRes.body.count, 1);
    assert.equal(filteredRes.body.data[0].name, 'Notion Plus');

    const sortedRes = await request(app)
      .get('/api/subscriptions')
      .query({ sortBy: 'monthlyEquivalent', order: 'desc' });
    assert.equal(sortedRes.status, 200);
    assert.equal(sortedRes.body.data[0].name, 'AWS Lightsail');

    // Renew active subscription
    const renewRes = await request(app)
      .post(`/api/subscriptions/${subA._id}/renew`)
      .send({ note: 'Paid via corporate card' });
    assert.equal(renewRes.status, 200);
    assert.equal(
      renewRes.body.data.subscription.nextRenewalDate,
      '2027-12-18T00:00:00.000Z'
    );
    assert.equal(renewRes.body.data.renewalLog.note, 'Paid via corporate card');

    // Pause subscription and confirm renewing while paused is rejected
    const pauseRes = await request(app)
      .patch(`/api/subscriptions/${subA._id}/status`)
      .send({ status: 'paused' });
    assert.equal(pauseRes.status, 200);
    assert.equal(pauseRes.body.data.status, 'paused');

    const blockedRenewRes = await request(app)
      .post(`/api/subscriptions/${subA._id}/renew`)
      .send({});
    assert.equal(blockedRenewRes.status, 400);

    // Verify detail endpoint includes renewal history
    const detailRes = await request(app).get(`/api/subscriptions/${subA._id}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.renewalHistory.length, 1);

    // Delete and ensure RenewalLog is cleaned up
    const deleteRes = await request(app).delete(`/api/subscriptions/${subA._id}`);
    assert.equal(deleteRes.status, 200);

    const remainingLogs = await RenewalLog.countDocuments({ subscriptionId: subA._id });
    assert.equal(remainingLogs, 0);
  });

  it('computes accurate summary analytics and persists budget settings', async () => {
    const budgetRes = await request(app).put('/api/settings/budget').send({
      monthlyBudget: 50,
      currency: 'USD',
      alertThresholdPercent: 80,
    });
    assert.equal(budgetRes.status, 200);
    assert.equal(budgetRes.body.data.monthlyBudget, 50);

    await Subscription.insertMany([
      {
        name: 'GitHub Copilot',
        provider: 'GitHub',
        category: 'Cloud & Dev',
        amount: 10,
        billingCycle: 'monthly',
        nextRenewalDate: new Date(Date.now() + 3 * 86400000),
        status: 'active',
      },
      {
        name: 'Annual Storage',
        provider: 'Google',
        category: 'Utilities',
        amount: 360,
        billingCycle: 'yearly',
        nextRenewalDate: new Date(Date.now() + 15 * 86400000),
        status: 'active',
      },
      {
        name: 'Paused Tool',
        provider: 'Acme',
        category: 'Other',
        amount: 20,
        billingCycle: 'monthly',
        nextRenewalDate: new Date(Date.now() + 20 * 86400000),
        status: 'paused',
      },
    ]);

    const summaryRes = await request(app).get('/api/subscriptions/summary');
    assert.equal(summaryRes.status, 200);
    const { totals, budget, categoryBreakdown } = summaryRes.body.data;

    // 10/mo + (360/12 = 30/mo) = 40/mo active; 20/mo paused
    assert.equal(totals.activeCount, 2);
    assert.equal(totals.pausedCount, 1);
    assert.equal(totals.activeMonthlySpend, 40);
    assert.equal(totals.projectedAnnualSpend, 480);
    assert.equal(totals.pausedMonthlySpend, 20);
    assert.equal(totals.dueWithin7DaysCount, 1);
    assert.equal(budget.utilizationPercent, 80);
    assert.equal(budget.status, 'warning');
    assert.equal(categoryBreakdown[0].category, 'Utilities');
    assert.equal(categoryBreakdown[0].monthlySpend, 30);
  });
});
