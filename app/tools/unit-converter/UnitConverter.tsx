'use client';

import { useMemo, useState } from 'react';
import {
  LENGTH_UNITS,
  STATE_LAND_UNITS,
  convertArea,
  convertLength,
  formatArea,
  unitsForState,
} from '@/lib/units';

type Tab = 'area' | 'length';

export default function UnitConverter() {
  const [tab, setTab] = useState<Tab>('area');
  const [stateId, setStateId] = useState('up');
  const [amount, setAmount] = useState('1');
  const [fromId, setFromId] = useState('bigha');
  const [toId, setToId] = useState('sqft');

  const [lenAmount, setLenAmount] = useState('1');
  const [lenFrom, setLenFrom] = useState('ft');
  const [lenTo, setLenTo] = useState('m');

  const units = useMemo(() => unitsForState(stateId), [stateId]);
  const localState = STATE_LAND_UNITS.find((s) => s.id === stateId);

  const from = units.find((u) => u.id === fromId) ?? units[0];
  const to = units.find((u) => u.id === toId) ?? units[0];
  const value = Number(amount);
  const converted = Number.isFinite(value) ? convertArea(value, from, to) : NaN;

  const lFrom = LENGTH_UNITS.find((u) => u.id === lenFrom) ?? LENGTH_UNITS[0];
  const lTo = LENGTH_UNITS.find((u) => u.id === lenTo) ?? LENGTH_UNITS[0];
  const lValue = Number(lenAmount);
  const lConverted = Number.isFinite(lValue) ? convertLength(lValue, lFrom, lTo) : NaN;

  function swap() {
    setFromId(toId);
    setToId(fromId);
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {(
          [
            ['area', 'Land area'],
            ['length', 'Length'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`chip ${
              tab === id
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-slate-300 bg-surface text-slate-700 hover:border-brand-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'area' ? (
        <>
          <div className="card space-y-4">
            <div>
              <label className="label" htmlFor="state">
                Your state
              </label>
              <select
                id="state"
                value={stateId}
                onChange={(e) => setStateId(e.target.value)}
                className="input"
              >
                {STATE_LAND_UNITS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.state}
                  </option>
                ))}
              </select>
              {localState && (
                <p className="mt-1.5 text-xs text-slate-500">
                  1 bigha = {localState.bighaSqFt.toLocaleString('en-IN')} sq ft here
                  {localState.sub &&
                    ` · ${localState.sub.perBigha} ${localState.sub.name.toLowerCase()} = 1 bigha`}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <div>
                <label className="label" htmlFor="amount">
                  From
                </label>
                <input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input mb-2"
                />
                <select
                  value={fromId}
                  onChange={(e) => setFromId(e.target.value)}
                  className="input"
                  aria-label="Convert from unit"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={swap}
                className="btn-ghost mb-0.5 h-10 self-end"
                aria-label="Swap units"
                title="Swap"
              >
                ⇄
              </button>

              <div>
                <span className="label">To</span>
                <div className="input mb-2 truncate bg-slate-50 font-semibold">
                  {formatArea(converted)}
                </div>
                <select
                  value={toId}
                  onChange={(e) => setToId(e.target.value)}
                  className="input"
                  aria-label="Convert to unit"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(from.note || to.note) && (
              <p className="text-xs text-slate-500">
                {from.note && <span>{from.name}: {from.note}. </span>}
                {to.note && to.id !== from.id && <span>{to.name}: {to.note}.</span>}
              </p>
            )}
          </div>

          <div className="card">
            <h2 className="mb-3 font-semibold text-slate-900">
              {formatArea(value)} {from.name.replace(/\s*\(.*\)/, '')} in every unit
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-100">
                  {units
                    .filter((u) => u.id !== from.id)
                    .map((u) => (
                      <tr key={u.id}>
                        <td className="py-2 pr-4 text-slate-600">{u.name}</td>
                        <td className="py-2 text-right font-semibold tabular-nums text-slate-900">
                          {formatArea(convertArea(value, from, u))}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <strong>Bigha, katha and biswa are not standardised.</strong> The values
            above are the ones most commonly cited for each state, but they can
            differ between districts and between pucca and kachha measures. For an
            actual property transaction, check your local revenue records.
          </p>
        </>
      ) : (
        <div className="card grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <div>
            <label className="label" htmlFor="len">
              From
            </label>
            <input
              id="len"
              type="number"
              value={lenAmount}
              onChange={(e) => setLenAmount(e.target.value)}
              className="input mb-2"
            />
            <select
              value={lenFrom}
              onChange={(e) => setLenFrom(e.target.value)}
              className="input"
              aria-label="Length from unit"
            >
              {LENGTH_UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setLenFrom(lenTo);
              setLenTo(lenFrom);
            }}
            className="btn-ghost mb-0.5 h-10 self-end"
            aria-label="Swap length units"
          >
            ⇄
          </button>

          <div>
            <span className="label">To</span>
            <div className="input mb-2 truncate bg-slate-50 font-semibold">
              {formatArea(lConverted)}
            </div>
            <select
              value={lenTo}
              onChange={(e) => setLenTo(e.target.value)}
              className="input"
              aria-label="Length to unit"
            >
              {LENGTH_UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
