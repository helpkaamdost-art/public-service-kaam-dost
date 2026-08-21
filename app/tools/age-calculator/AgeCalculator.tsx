'use client';

import { useMemo, useState } from 'react';
import { calculateAge, daysBetween, formatDate } from '@/lib/dates';

function toInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parses yyyy-mm-dd as a LOCAL date. `new Date(str)` would parse it as UTC. */
function fromInputValue(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export default function AgeCalculator() {
  const today = useMemo(() => new Date(), []);
  const [dobValue, setDobValue] = useState('1998-05-20');
  const [asOfValue, setAsOfValue] = useState(toInputValue(today));

  const { result, error } = useMemo(() => {
    const dob = fromInputValue(dobValue);
    const asOf = fromInputValue(asOfValue);
    if (!dob || !asOf) return { result: null, error: 'Enter both dates' };
    try {
      return { result: calculateAge(dob, asOf), error: null };
    } catch (e) {
      return {
        result: null,
        error: e instanceof Error ? e.message : 'Invalid dates',
      };
    }
  }, [dobValue, asOfValue]);

  const gap = useMemo(() => {
    const a = fromInputValue(dobValue);
    const b = fromInputValue(asOfValue);
    return a && b ? daysBetween(a, b) : 0;
  }, [dobValue, asOfValue]);

  return (
    <div className="space-y-5">
      <div className="card grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="dob">
            Date of birth
          </label>
          <input
            id="dob"
            type="date"
            value={dobValue}
            max={asOfValue}
            onChange={(e) => setDobValue(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="asof">
            Age as on
          </label>
          <input
            id="asof"
            type="date"
            value={asOfValue}
            onChange={(e) => setAsOfValue(e.target.value)}
            className="input"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Set this to an exam&rsquo;s cut-off date to check eligibility.
          </p>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {result && (
        <>
          <div className="card">
            <p className="text-sm text-slate-500">Exact age</p>
            <p className="mt-1 text-3xl font-bold text-slate-900 sm:text-4xl">
              {result.years}
              <span className="ml-1 text-lg font-medium text-slate-500">y</span>{' '}
              {result.months}
              <span className="ml-1 text-lg font-medium text-slate-500">m</span>{' '}
              {result.days}
              <span className="ml-1 text-lg font-medium text-slate-500">d</span>
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Born on a <strong>{result.bornOn}</strong>.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card">
              <h2 className="mb-3 font-semibold text-slate-900">
                The same age, other ways
              </h2>
              <dl className="space-y-2 text-sm">
                <Row label="Total months" value={result.totalMonths.toLocaleString('en-IN')} />
                <Row label="Total weeks" value={result.totalWeeks.toLocaleString('en-IN')} />
                <Row label="Total days" value={result.totalDays.toLocaleString('en-IN')} />
                <Row
                  label="Total hours"
                  value={(result.totalDays * 24).toLocaleString('en-IN')}
                />
              </dl>
            </div>

            <div className="card">
              <h2 className="mb-3 font-semibold text-slate-900">Next birthday</h2>
              <p className="text-2xl font-bold text-accent">
                {result.daysToNextBirthday === 0
                  ? 'Today'
                  : `${result.daysToNextBirthday} days`}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {formatDate(result.nextBirthday)} — a{' '}
                {result.nextBirthday.toLocaleDateString('en-IN', { weekday: 'long' })}
              </p>
              <p className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-500">
                {gap.toLocaleString('en-IN')} days between the two dates above.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 last:border-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold tabular-nums text-slate-900">{value}</dd>
    </div>
  );
}
