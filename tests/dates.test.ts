import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateAge, daysBetween } from '../lib/dates.ts';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

test('borrows days from the previous month correctly', () => {
  // One day short of the 24th birthday.
  const age = calculateAge(d(2000, 1, 15), d(2024, 1, 14));
  assert.equal(age.years, 23);
  assert.equal(age.months, 11);
  assert.equal(age.days, 30); // December has 31 days
});

test('exact birthday reports a clean age and zero days to next', () => {
  const age = calculateAge(d(2000, 6, 10), d(2024, 6, 10));
  assert.equal(age.years, 24);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
  assert.equal(age.daysToNextBirthday, 0);
});

test('29 February birthday works on a leap day', () => {
  const age = calculateAge(d(2004, 2, 29), d(2024, 2, 29));
  assert.equal(age.years, 20);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
});

test('29 February birthday rolls to 1 March in a non-leap year', () => {
  const before = calculateAge(d(2004, 2, 29), d(2023, 2, 28));
  assert.equal(before.years, 18, 'not yet 19 on 28 Feb');

  const on = calculateAge(d(2004, 2, 29), d(2023, 3, 1));
  assert.equal(on.years, 19);
  assert.equal(on.months, 0);
  assert.equal(on.days, 0);
});

test('next birthday never lands in the past', () => {
  const age = calculateAge(d(1990, 3, 5), d(2024, 8, 20));
  assert.ok(age.nextBirthday > d(2024, 8, 20));
  assert.equal(age.nextBirthday.getFullYear(), 2025);
  assert.ok(age.daysToNextBirthday > 0 && age.daysToNextBirthday <= 366);
});

test('total days is not derived from a 365-day approximation', () => {
  // 2000-01-01 to 2024-01-01 spans 6 leap days, so 8766 days, not 8760.
  const age = calculateAge(d(2000, 1, 1), d(2024, 1, 1));
  assert.equal(age.totalDays, 8766);
  assert.equal(age.years, 24);
});

test('future date of birth is rejected', () => {
  assert.throws(() => calculateAge(d(2030, 1, 1), d(2024, 1, 1)), /future/);
});

test('daysBetween is symmetric and ignores order', () => {
  assert.equal(daysBetween(d(2024, 1, 1), d(2024, 3, 1)), 60); // 2024 is a leap year
  assert.equal(daysBetween(d(2024, 3, 1), d(2024, 1, 1)), 60);
});
