/**
 * Loan EMI maths. Pure functions — no DOM, no React — so they can be unit tested
 * directly with `node --test`.
 */

export interface EmiInput {
  /** Principal in rupees. */
  principal: number;
  /** Nominal annual interest rate, as a percentage. e.g. 8.5 */
  annualRatePercent: number;
  /** Loan tenure in months. */
  months: number;
}

export interface AmortisationRow {
  month: number;
  openingBalance: number;
  emi: number;
  interest: number;
  principal: number;
  closingBalance: number;
}

export interface EmiResult {
  emi: number;
  totalPayment: number;
  totalInterest: number;
  schedule: AmortisationRow[];
}

/**
 * Standard reducing-balance EMI:
 *
 *        P · r · (1 + r)^n
 *   E = ---------------------
 *         (1 + r)^n − 1
 *
 * where r is the MONTHLY rate. A 0% loan divides by zero in that formula, so it
 * gets its own branch.
 */
export function calculateEmi({
  principal,
  annualRatePercent,
  months,
}: EmiInput): number {
  if (principal <= 0 || months <= 0) return 0;

  const r = annualRatePercent / 12 / 100;
  if (r === 0) return principal / months;

  const growth = Math.pow(1 + r, months);
  return (principal * r * growth) / (growth - 1);
}

/**
 * Month-by-month breakdown.
 *
 * The final instalment is adjusted to clear any residual balance — otherwise
 * floating-point drift leaves a few paise outstanding, which looks like a bug
 * to anyone comparing against their bank statement.
 */
export function buildSchedule({
  principal,
  annualRatePercent,
  months,
}: EmiInput): EmiResult {
  const emi = calculateEmi({ principal, annualRatePercent, months });
  const r = annualRatePercent / 12 / 100;

  const schedule: AmortisationRow[] = [];
  let balance = principal;
  let totalPayment = 0;
  let totalInterest = 0;

  for (let month = 1; month <= months; month++) {
    const interest = balance * r;
    const isLast = month === months;

    // On the last row, pay off exactly what remains.
    const payment = isLast ? balance + interest : emi;
    const principalPaid = payment - interest;
    const closing = isLast ? 0 : balance - principalPaid;

    schedule.push({
      month,
      openingBalance: balance,
      emi: payment,
      interest,
      principal: principalPaid,
      closingBalance: Math.max(0, closing),
    });

    totalPayment += payment;
    totalInterest += interest;
    balance = closing;
  }

  return { emi, totalPayment, totalInterest, schedule };
}

/** Indian digit grouping: 12,34,567 rather than 1,234,567. */
export function formatInr(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCompactInr(value: number): string {
  if (value >= 1e7) return `₹${(value / 1e7).toFixed(2)} Cr`;
  if (value >= 1e5) return `₹${(value / 1e5).toFixed(2)} L`;
  return formatInr(value);
}
