import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LENGTH_UNITS,
  STANDARD_AREA_UNITS,
  convertArea,
  convertLength,
  unitsForState,
} from '../lib/units.ts';

const unit = (id: string, stateId = 'up') => {
  const found = unitsForState(stateId).find((u) => u.id === id);
  if (!found) throw new Error(`no unit ${id}`);
  return found;
};

test('an acre is exactly 43,560 square feet', () => {
  assert.equal(convertArea(1, unit('acre'), unit('sqft')), 43560);
});

test('a gaj is one square yard', () => {
  assert.equal(convertArea(1, unit('sqyd'), unit('sqft')), 9);
});

test('100 cent make one acre', () => {
  assert.ok(Math.abs(convertArea(100, unit('cent'), unit('acre')) - 1) < 1e-9);
});

test('cent and decimal are the same size', () => {
  assert.equal(unit('cent').sqFt, unit('decimal').sqFt);
});

test('a hectare is 2.47105 acres', () => {
  const acres = convertArea(1, unit('hectare'), unit('acre'));
  assert.ok(Math.abs(acres - 2.47105) < 0.0001, `got ${acres}`);
});

test('a kanal is 20 marla', () => {
  assert.equal(convertArea(1, unit('kanal'), unit('marla')), 20);
});

test('bigha changes size with the selected state', () => {
  assert.equal(unit('bigha', 'up').sqFt, 27000);
  assert.equal(unit('bigha', 'wb').sqFt, 14400);
  assert.equal(unit('bigha', 'uk').sqFt, 6804);
  // The whole reason the state selector exists:
  assert.notEqual(unit('bigha', 'up').sqFt, unit('bigha', 'uk').sqFt);
});

test('West Bengal katha is 720 sq ft and 20 make a bigha', () => {
  assert.equal(unit('sub', 'wb').sqFt, 720);
  assert.equal(convertArea(20, unit('sub', 'wb'), unit('bigha', 'wb')), 1);
});

test('states without a local subdivision expose only bigha', () => {
  const ids = unitsForState('mp').map((u) => u.id);
  assert.ok(ids.includes('bigha'));
  assert.ok(!ids.includes('sub'));
});

test('an unknown state falls back to standard units only', () => {
  assert.equal(unitsForState('zz').length, STANDARD_AREA_UNITS.length);
});

test('conversion round-trips without drift', () => {
  const from = unit('bigha', 'br');
  const to = unit('sqm');
  const there = convertArea(3.7, from, to);
  const back = convertArea(there, to, from);
  assert.ok(Math.abs(back - 3.7) < 1e-9, `got ${back}`);
});

test('length conversions use exact international definitions', () => {
  const ft = LENGTH_UNITS.find((u) => u.id === 'ft')!;
  const m = LENGTH_UNITS.find((u) => u.id === 'm')!;
  const mi = LENGTH_UNITS.find((u) => u.id === 'mi')!;
  assert.equal(convertLength(1, ft, m), 0.3048);
  assert.ok(Math.abs(convertLength(1, mi, ft) - 5280) < 1e-9);
});
