/**
 * Calendar date arithmetic. Pure functions, unit tested.
 *
 * All inputs are treated as local calendar dates with the time zeroed. Age is a
 * calendar concept, not an elapsed-milliseconds one — someone born on 29 Feb is
 * a year older on 1 March in non-leap years, and no amount of dividing by
 * 31,557,600,000 gets that right.
 */

export interface AgeBreakdown {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  totalMonths: number;
  /** Days until the next birthday. 0 means today is the birthday. */
  daysToNextBirthday: number;
  nextBirthday: Date;
  /** Weekday name the person was born on. */
  bornOn: string;
}

const MS_PER_DAY = 86_400_000;

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Days in the month before `date`'s month — needed when borrowing days. */
function daysInPreviousMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), 0).getDate();
}

export function calculateAge(birth: Date, on: Date = new Date()): AgeBreakdown {
  const dob = startOfDay(birth);
  const today = startOfDay(on);

  if (dob > today) throw new Error('Date of birth cannot be in the future');

  let years = today.getFullYear() - dob.getFullYear();
  let months = today.getMonth() - dob.getMonth();
  let days = today.getDate() - dob.getDate();

  // Borrow days from the previous month, then borrow a month from the year.
  if (days < 0) {
    months -= 1;
    days += daysInPreviousMonth(today);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.round((today.getTime() - dob.getTime()) / MS_PER_DAY);

  // Next birthday: this year's occurrence, or next year's if it has passed.
  // Feb 29 birthdays roll to Mar 1 in non-leap years, matching Indian convention.
  let nextBirthday = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
  if (nextBirthday.getMonth() !== dob.getMonth()) {
    nextBirthday = new Date(today.getFullYear(), dob.getMonth() + 1, 1);
  }
  if (nextBirthday < today) {
    nextBirthday = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
    if (nextBirthday.getMonth() !== dob.getMonth()) {
      nextBirthday = new Date(today.getFullYear() + 1, dob.getMonth() + 1, 1);
    }
  }

  return {
    years,
    months,
    days,
    totalDays,
    totalWeeks: Math.floor(totalDays / 7),
    totalMonths: years * 12 + months,
    daysToNextBirthday: Math.round(
      (nextBirthday.getTime() - today.getTime()) / MS_PER_DAY,
    ),
    nextBirthday,
    bornOn: dob.toLocaleDateString('en-IN', { weekday: 'long' }),
  };
}

/** Whole days between two dates, ignoring time of day. Always non-negative. */
export function daysBetween(a: Date, b: Date): number {
  return Math.abs(
    Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / MS_PER_DAY),
  );
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
