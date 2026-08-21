import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEmi, buildSchedule } from '../lib/finance.ts';

test('EMI matches the standard reducing-balance figure', () => {
  // ₹10L at 10% for 10 years is a well-published benchmark: ₹13,215.07
  const emi = calculateEmi({
    principal: 1_000_000,
    annualRatePercent: 10,
    months: 120,
  });
  assert.ok(Math.abs(emi - 13215.07) < 0.5, `expected ~13215.07, got ${emi}`);
});

test('zero-interest loan divides evenly and avoids divide-by-zero', () => {
  const emi = calculateEmi({ principal: 120_000, annualRatePercent: 0, months: 12 });
  assert.equal(emi, 10_000);
});

test('invalid inputs return zero rather than NaN', () => {
  assert.equal(calculateEmi({ principal: 0, annualRatePercent: 8, months: 12 }), 0);
  assert.equal(calculateEmi({ principal: 1000, annualRatePercent: 8, months: 0 }), 0);
});

test('schedule closes at exactly zero balance', () => {
  const { schedule } = buildSchedule({
    principal: 2_500_000,
    annualRatePercent: 8.5,
    months: 240,
  });
  assert.equal(schedule.length, 240);
  assert.equal(schedule[schedule.length - 1].closingBalance, 0);
});

test('principal repaid over the schedule equals the loan amount', () => {
  const principal = 2_500_000;
  const { schedule } = buildSchedule({
    principal,
    annualRatePercent: 8.5,
    months: 240,
  });
  const repaid = schedule.reduce((sum, r) => sum + r.principal, 0);
  assert.ok(Math.abs(repaid - principal) < 0.01, `repaid ${repaid} vs ${principal}`);
});

test('total payment equals principal plus total interest', () => {
  const principal = 800_000;
  const { totalPayment, totalInterest } = buildSchedule({
    principal,
    annualRatePercent: 11.25,
    months: 60,
  });
  assert.ok(Math.abs(totalPayment - (principal + totalInterest)) < 0.01);
});

test('early instalments are interest-heavy, late ones principal-heavy', () => {
  const { schedule } = buildSchedule({
    principal: 5_000_000,
    annualRatePercent: 9,
    months: 240,
  });
  assert.ok(schedule[0].interest > schedule[0].principal);
  const last = schedule[schedule.length - 1];
  assert.ok(last.principal > last.interest);
});
