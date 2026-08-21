/**
 * Land area conversion, with the part most tool sites get wrong: bigha, katha
 * and biswa are NOT standardised units. Their size varies by state, and in some
 * places by district and by whether the land is "pucca" or "kachha".
 *
 * So rather than publishing a single wrong number, this module keys the local
 * units off a state selection and is explicit about the uncertainty.
 *
 * Everything is normalised to square feet.
 */

// ---------------------------------------------------------------------------
// Units that ARE standardised
// ---------------------------------------------------------------------------

export interface AreaUnit {
  id: string;
  name: string;
  /** How many square feet in one of this unit. */
  sqFt: number;
  note?: string;
}

export const STANDARD_AREA_UNITS: AreaUnit[] = [
  { id: 'sqft', name: 'Square feet (sq ft)', sqFt: 1 },
  { id: 'sqm', name: 'Square metre (sq m)', sqFt: 10.763910417 },
  { id: 'sqyd', name: 'Gaj / Square yard', sqFt: 9, note: '1 gaj = 1 sq yard = 9 sq ft' },
  { id: 'acre', name: 'Acre', sqFt: 43560 },
  { id: 'hectare', name: 'Hectare', sqFt: 107639.104 },
  { id: 'cent', name: 'Cent', sqFt: 435.6, note: 'South India. 100 cent = 1 acre' },
  { id: 'decimal', name: 'Decimal', sqFt: 435.6, note: 'East India. Same size as a cent' },
  { id: 'ground', name: 'Ground', sqFt: 2400, note: 'Tamil Nadu' },
  { id: 'guntha', name: 'Guntha', sqFt: 1089, note: 'Maharashtra, Karnataka' },
  { id: 'marla', name: 'Marla', sqFt: 272.25, note: 'Punjab, Haryana' },
  { id: 'kanal', name: 'Kanal', sqFt: 5445, note: '1 kanal = 20 marla' },
  { id: 'are', name: 'Are', sqFt: 1076.391 },
];

// ---------------------------------------------------------------------------
// Units that are NOT standardised
// ---------------------------------------------------------------------------

export interface StateLandUnits {
  id: string;
  state: string;
  /** Square feet in one bigha, per the value most commonly cited for that state. */
  bighaSqFt: number;
  /** The local subdivision of a bigha, where one is in common use. */
  sub?: { name: string; perBigha: number };
}

/**
 * Commonly cited values. Treat them as a starting point, not as law — revenue
 * records in your own tehsil are the only authority that matters for a deal.
 */
export const STATE_LAND_UNITS: StateLandUnits[] = [
  { id: 'as', state: 'Assam', bighaSqFt: 14400, sub: { name: 'Katha', perBigha: 5 } },
  { id: 'br', state: 'Bihar', bighaSqFt: 27220, sub: { name: 'Katha', perBigha: 20 } },
  { id: 'gj', state: 'Gujarat', bighaSqFt: 17427 },
  { id: 'hr', state: 'Haryana', bighaSqFt: 27225, sub: { name: 'Biswa', perBigha: 20 } },
  { id: 'hp', state: 'Himachal Pradesh', bighaSqFt: 8712, sub: { name: 'Biswa', perBigha: 20 } },
  { id: 'jh', state: 'Jharkhand', bighaSqFt: 27211, sub: { name: 'Katha', perBigha: 20 } },
  { id: 'mp', state: 'Madhya Pradesh', bighaSqFt: 12000 },
  { id: 'pb', state: 'Punjab', bighaSqFt: 9070, sub: { name: 'Biswa', perBigha: 20 } },
  {
    id: 'rj-pucca',
    state: 'Rajasthan (pucca bigha)',
    bighaSqFt: 27225,
    sub: { name: 'Biswa', perBigha: 20 },
  },
  {
    id: 'rj-kachha',
    state: 'Rajasthan (kachha bigha)',
    bighaSqFt: 17424,
    sub: { name: 'Biswa', perBigha: 20 },
  },
  { id: 'up', state: 'Uttar Pradesh', bighaSqFt: 27000, sub: { name: 'Biswa', perBigha: 20 } },
  { id: 'uk', state: 'Uttarakhand', bighaSqFt: 6804, sub: { name: 'Biswa', perBigha: 20 } },
  { id: 'wb', state: 'West Bengal', bighaSqFt: 14400, sub: { name: 'Katha', perBigha: 20 } },
];

/** Full unit list for a chosen state: the standard units plus its local ones. */
export function unitsForState(stateId: string): AreaUnit[] {
  const local = STATE_LAND_UNITS.find((s) => s.id === stateId);
  if (!local) return STANDARD_AREA_UNITS;

  const units: AreaUnit[] = [
    ...STANDARD_AREA_UNITS,
    {
      id: 'bigha',
      name: `Bigha (${local.state})`,
      sqFt: local.bighaSqFt,
      note: 'Varies by state and sometimes by district',
    },
  ];

  if (local.sub) {
    units.push({
      id: 'sub',
      name: `${local.sub.name} (${local.state})`,
      sqFt: local.bighaSqFt / local.sub.perBigha,
      note: `${local.sub.perBigha} ${local.sub.name.toLowerCase()} = 1 bigha`,
    });
  }

  return units;
}

export function convertArea(
  value: number,
  fromUnit: AreaUnit,
  toUnit: AreaUnit,
): number {
  return (value * fromUnit.sqFt) / toUnit.sqFt;
}

/**
 * Significant-figure friendly formatting. Land conversions span nine orders of
 * magnitude — 0.000009 hectares and 4,356,000 sq ft both need to read cleanly.
 */
export function formatArea(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';

  const abs = Math.abs(value);
  if (abs >= 1e9) return value.toExponential(4);
  if (abs >= 1000) return value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  if (abs >= 1) return value.toLocaleString('en-IN', { maximumFractionDigits: 4 });
  if (abs >= 0.0001) return value.toFixed(6).replace(/0+$/, '');
  return value.toExponential(4);
}

// ---------------------------------------------------------------------------
// Length (secondary)
// ---------------------------------------------------------------------------

export interface LengthUnit {
  id: string;
  name: string;
  /** Metres in one of this unit. */
  metres: number;
}

export const LENGTH_UNITS: LengthUnit[] = [
  { id: 'mm', name: 'Millimetre', metres: 0.001 },
  { id: 'cm', name: 'Centimetre', metres: 0.01 },
  { id: 'm', name: 'Metre', metres: 1 },
  { id: 'km', name: 'Kilometre', metres: 1000 },
  { id: 'in', name: 'Inch', metres: 0.0254 },
  { id: 'ft', name: 'Foot', metres: 0.3048 },
  { id: 'yd', name: 'Yard / Gaj', metres: 0.9144 },
  { id: 'mi', name: 'Mile', metres: 1609.344 },
];

export function convertLength(
  value: number,
  from: LengthUnit,
  to: LengthUnit,
): number {
  return (value * from.metres) / to.metres;
}
