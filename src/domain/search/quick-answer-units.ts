interface Unit {
  label: string;
  scale: number;
  origin?: number;
}

function unit(label: string, scale: number, origin = 0): Unit {
  return { label, scale, origin };
}

// Scales are relative to a common unit in each group (meters, grams, seconds,
// liters, meters per second, and degrees Celsius, respectively).
const UNIT_GROUPS: ReadonlyArray<Readonly<Record<string, Unit>>> = [
  {
    mm: unit('mm', 0.001), cm: unit('cm', 0.01), m: unit('m', 1), km: unit('km', 1000),
    in: unit('in', 0.0254), ft: unit('ft', 0.3048), yd: unit('yd', 0.9144), mi: unit('mi', 1609.344)
  },
  { mg: unit('mg', 0.001), g: unit('g', 1), kg: unit('kg', 1000), oz: unit('oz', 28.349523125), lb: unit('lb', 453.59237) },
  { ms: unit('ms', 0.001), s: unit('s', 1), min: unit('min', 60), h: unit('h', 3600), d: unit('d', 86400) },
  { ml: unit('mL', 0.001), l: unit('L', 1), pt: unit('US pt', 0.473176473), qt: unit('US qt', 0.946352946), gal: unit('US gal', 3.785411784) },
  { 'm/s': unit('m/s', 1), 'km/h': unit('km/h', 1 / 3.6), mph: unit('mph', 0.44704), kt: unit('kt', 1852 / 3600) },
  { c: unit('°C', 1), f: unit('°F', 5 / 9, 32), k: unit('K', 1, 273.15) }
];

const GROUP_BY_UNIT = new Map(UNIT_GROUPS.flatMap((group) => Object.keys(group).map((key) => [key, group] as const)));
const UNIT_KEYS = [...GROUP_BY_UNIT.keys()];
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

function convertUnits(text: string): { source: string; values: string[] } | null {
  const [amount, from, separator, to, extra] = readParts(text);
  const group = GROUP_BY_UNIT.get(from);
  if (extra !== undefined || !group || !AMOUNT.test(amount) || (separator && separator !== 'to')) return null;
  // Only offer values within the source unit's group.
  if (to && GROUP_BY_UNIT.get(to) !== group) return null;

  const sourceUnit = group[from];
  const inBaseUnit = (Number(amount) - (sourceUnit.origin ?? 0)) * sourceUnit.scale;
  const alternatives = Object.entries(group).filter(([key]) => key !== from && key !== to);
  const targets = to ? [[to, group[to]] as const, ...alternatives] : alternatives;
  if (!to && !('c' in group)) {
    const score = (target: Unit) => Math.abs(Math.log10(Math.abs(inBaseUnit / target.scale) || 1));
    targets.sort(([, left], [, right]) => score(left) - score(right));
  }
  const values = targets.map(([, target]) => {
    const result = inBaseUnit / target.scale + (target.origin ?? 0);
    const value = 'c' in group && Math.abs(result) < 1e-10 ? 0 : result;
    return `${format(value)} ${target.label}`;
  });
  return { source: `${format(Number(amount))} ${sourceUnit.label}`, values };
}

export { convertUnits, isUnitInput };
