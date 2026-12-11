const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  toMonthlyAmount,
  toYearlyAmount,
  advanceRenewalDate,
  daysUntil,
} = require('../src/utils/billingUtils');

describe('billingUtils', () => {
  it('normalizes weekly, monthly, quarterly, and yearly amounts to monthly', () => {
    assert.equal(toMonthlyAmount(10, 'monthly'), 10);
    assert.equal(toMonthlyAmount(120, 'yearly'), 10);
    assert.equal(toMonthlyAmount(90, 'quarterly'), 30);
    assert.equal(toMonthlyAmount(12, 'weekly'), 52);
  });

  it('computes annualized cost from billing cycle', () => {
    assert.equal(toYearlyAmount(15, 'monthly'), 180);
    assert.equal(toYearlyAmount(60, 'quarterly'), 240);
  });

  it('throws on unsupported billing cycle', () => {
    assert.throws(() => toMonthlyAmount(10, 'daily'), /Unsupported billing cycle/);
    assert.throws(() => advanceRenewalDate('2026-01-01', 'daily'), /Unsupported billing cycle/);
  });

  it('advances renewal dates accurately across cycles and clamps end-of-month dates', () => {
    const weekly = advanceRenewalDate('2026-03-01T00:00:00.000Z', 'weekly');
    assert.equal(weekly.toISOString(), '2026-03-08T00:00:00.000Z');

    const jan31NonLeap = advanceRenewalDate('2026-01-31T00:00:00.000Z', 'monthly');
    assert.equal(jan31NonLeap.toISOString(), '2026-02-28T00:00:00.000Z');

    const jan31Leap = advanceRenewalDate('2024-01-31T00:00:00.000Z', 'monthly');
    assert.equal(jan31Leap.toISOString(), '2024-02-29T00:00:00.000Z');

    const quarterly = advanceRenewalDate('2026-11-15T00:00:00.000Z', 'quarterly');
    assert.equal(quarterly.toISOString(), '2027-02-15T00:00:00.000Z');

    const yearly = advanceRenewalDate('2024-02-29T00:00:00.000Z', 'yearly');
    assert.equal(yearly.toISOString(), '2025-02-28T00:00:00.000Z');
  });

  it('computes integer days until target UTC date', () => {
    const now = new Date('2026-05-10T14:30:00.000Z');
    assert.equal(daysUntil('2026-05-10T00:00:00.000Z', now), 0);
    assert.equal(daysUntil('2026-05-15T00:00:00.000Z', now), 5);
    assert.equal(daysUntil('2026-05-07T00:00:00.000Z', now), -3);
  });
});
