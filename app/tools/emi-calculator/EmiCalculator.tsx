'use client';

import { useMemo, useState } from 'react';
import { buildSchedule, formatInr, formatCompactInr } from '@/lib/finance';

export default function EmiCalculator() {
  const [principal, setPrincipal] = useState(2_500_000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);
  const [showAll, setShowAll] = useState(false);

  const months = Math.round(years * 12);

  const result = useMemo(
    () => buildSchedule({ principal, annualRatePercent: rate, months }),
    [principal, rate, months],
  );

  const interestShare =
    result.totalPayment > 0 ? result.totalInterest / result.totalPayment : 0;

  // Donut geometry: one circle, one dash-offset arc for the interest slice.
  const R = 54;
  const CIRC = 2 * Math.PI * R;

  const visibleRows = showAll ? result.schedule : result.schedule.slice(0, 12);

  return (
    <div className="space-y-5">
      <div className="card space-y-5">
        <Field
          label="Loan amount"
          value={principal}
          display={formatCompactInr(principal)}
          min={50_000}
          max={50_000_000}
          step={50_000}
          onChange={setPrincipal}
        />
        <Field
          label="Interest rate (per year)"
          value={rate}
          display={`${rate.toFixed(2)}%`}
          min={1}
          max={30}
          step={0.05}
          onChange={setRate}
        />
        <Field
          label="Tenure"
          value={years}
          display={`${years} year${years === 1 ? '' : 's'} (${months} months)`}
          min={1}
          max={30}
          step={1}
          onChange={setYears}
        />
      </div>

      <div className="card">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke="#2563eb"
              strokeWidth="16"
            />
            <circle
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="16"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC * (1 - interestShare)}
            />
          </svg>

          <div className="flex-1 space-y-3">
            <div>
              <p className="text-sm text-slate-500">Monthly EMI</p>
              <p className="text-3xl font-bold text-slate-900">
                {formatInr(result.emi)}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />
                  Principal
                </dt>
                <dd className="font-semibold text-slate-900">
                  {formatCompactInr(principal)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  Total interest
                </dt>
                <dd className="font-semibold text-slate-900">
                  {formatCompactInr(result.totalInterest)}
                </dd>
              </div>
              <div className="col-span-2 border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Total you repay</dt>
                <dd className="font-semibold text-slate-900">
                  {formatCompactInr(result.totalPayment)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          Interest is <strong>{Math.round(interestShare * 100)}%</strong> of
          everything you will pay. On this loan you repay{' '}
          {(result.totalPayment / principal).toFixed(2)}× what you borrowed.
        </p>
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold text-slate-900">Amortisation schedule</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="pb-2 pr-3 font-medium">Month</th>
                <th className="pb-2 pr-3 text-right font-medium">EMI</th>
                <th className="pb-2 pr-3 text-right font-medium">Interest</th>
                <th className="pb-2 pr-3 text-right font-medium">Principal</th>
                <th className="pb-2 text-right font-medium">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.map((row) => (
                <tr key={row.month} className="tabular-nums">
                  <td className="py-1.5 pr-3 text-slate-500">{row.month}</td>
                  <td className="py-1.5 pr-3 text-right">{formatInr(row.emi)}</td>
                  <td className="py-1.5 pr-3 text-right text-amber-700">
                    {formatInr(row.interest)}
                  </td>
                  <td className="py-1.5 pr-3 text-right text-brand-700">
                    {formatInr(row.principal)}
                  </td>
                  <td className="py-1.5 text-right text-slate-600">
                    {formatInr(row.closingBalance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {result.schedule.length > 12 && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="btn-ghost mt-3"
          >
            {showAll
              ? 'Show first year only'
              : `Show all ${result.schedule.length} months`}
          </button>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-sm font-semibold text-slate-900">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-brand-600"
        aria-label={label}
      />
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (!Number.isNaN(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
        className="input mt-2"
      />
    </div>
  );
}
