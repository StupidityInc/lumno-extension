interface Unit {
  label: string;
  scale: number;
  defaultTarget: string;
  origin: number;
}

function unit(label: string, scale: number, defaultTarget: string, origin = 0): Unit {
  return { label, scale, defaultTarget, origin };
}

// Scales are relative to a common unit in each group (meters, grams, seconds,
// liters, meters per second, and degrees Celsius, respectively).
const UNIT_GROUPS: ReadonlyArray<Readonly<Record<string, Unit>>> = [
  {
    mm: unit('mm', 0.001, 'in'), cm: unit('cm', 0.01, 'in'), m: unit('m', 1, 'ft'), km: unit('km', 1000, 'mi'),
    in: unit('in', 0.0254, 'cm'), ft: unit('ft', 0.3048, 'm'), yd: unit('yd', 0.9144, 'm'), mi: unit('mi', 1609.344, 'km')
  },
  {
    mg: unit('mg', 0.001, 'oz'), g: unit('g', 1, 'oz'), kg: unit('kg', 1000, 'lb'),
    oz: unit('oz', 28.349523125, 'g'), lb: unit('lb', 453.59237, 'kg')
  },
  {
    ms: unit('ms', 0.001, 's'), s: unit('s', 1, 'min'), min: unit('min', 60, 's'),
    h: unit('h', 3600, 'min'), d: unit('d', 86400, 'h')
  },
  {
    ml: unit('mL', 0.001, 'pt'), l: unit('L', 1, 'gal'), pt: unit('US pt', 0.473176473, 'ml'),
    qt: unit('US qt', 0.946352946, 'l'), gal: unit('US gal', 3.785411784, 'l')
  },
  {
    'm/s': unit('m/s', 1, 'mph'), 'km/h': unit('km/h', 1 / 3.6, 'mph'),
    mph: unit('mph', 0.44704, 'km/h'), kt: unit('kt', 1852 / 3600, 'km/h')
  },
  { c: unit('°C', 1, 'f'), f: unit('°F', 5 / 9, 'c', 32), k: unit('K', 1, 'c', 273.15) }
];

const GROUP_BY_UNIT = new Map(UNIT_GROUPS.flatMap((group) => Object.keys(group).map((key) => [key, group] as const)));
const UNIT_KEYS = [...GROUP_BY_UNIT.keys()];
const UNIT_PREFERENCES = ['automatic', 'metric', 'us'] as const;
type UnitPreference = typeof UNIT_PREFERENCES[number];

const US_UNITS = new Set(['in', 'ft', 'yd', 'mi', 'oz', 'lb', 'pt', 'qt', 'gal', 'mph', 'f']);
const AMOUNT = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

function readParts(text: string): string[] {
  return text.toLowerCase().replaceAll('−', '-')
    .replace(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?=[a-z°])/, '$1 ')
    .replaceAll('°', '').trim().split(/\s+/);
}

function isUnitInput(text: string): boolean {
  const [amount, from = '', separator = '', to = '', extra] = readParts(text);
  return extra === undefined && /^[+-]?\d*(?:\.\d*)?$/.test(amount) && 'to'.startsWith(separator) &&
    UNIT_KEYS.some((key) => key.startsWith(from)) && UNIT_KEYS.some((key) => key.startsWith(to));
}

function format(value: number): string {
  return Number(value.toPrecision(6)).toString();
}

function convertUnits(text: string, preference: UnitPreference): { source: string; values: string[]; explicitTarget: boolean } | null {
  const [amount, from, separator, to, extra] = readParts(text);
  const group = GROUP_BY_UNIT.get(from);
  if (extra !== undefined || !group || !AMOUNT.test(amount) || (separator && separator !== 'to')) return null;
  // Only offer values within the source unit's group.
  if (to && GROUP_BY_UNIT.get(to) !== group) return null;

  const sourceUnit = group[from];
  const inBaseUnit = (Number(amount) - sourceUnit.origin) * sourceUnit.scale;
  const alternatives = Object.entries(group).filter(([key]) => key !== from);
  if (!('c' in group)) {
    const score = (target: Unit) => Math.abs(Math.log10(Math.abs(inBaseUnit / target.scale) || 1));
    alternatives.sort(([, left], [, right]) => score(left) - score(right));
  }
  const preferred = preference === 'automatic' || 's' in group
    ? undefined
    : alternatives.find(([key]) => key !== 'kt' && US_UNITS.has(key) === (preference === 'us'));
  const targetKey = to || preferred?.[0] || sourceUnit.defaultTarget;
  const targets = [[targetKey, group[targetKey]] as const, ...alternatives.filter(([key]) => key !== targetKey)];
  const values = targets.map(([, target]) => {
    const result = inBaseUnit / target.scale + target.origin;
    const value = 'c' in group && Math.abs(result) < 1e-10 ? 0 : result;
    return `${format(value)} ${target.label}`;
  });
  return { source: `${format(Number(amount))} ${sourceUnit.label}`, values, explicitTarget: Boolean(to) };
}

export { convertUnits, isUnitInput, UNIT_PREFERENCES };
export type { UnitPreference };
