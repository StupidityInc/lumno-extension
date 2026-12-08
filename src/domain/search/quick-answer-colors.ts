const HEX = /^#([\da-f]{3,8})$/i;
const FUNCTION = /^(rgba?|hsla?|hwb)\((.*)\)$/i;
const CHANNEL = /^(?:\d+(?:\.\d*)?|\.\d+)%?$/;
const HUE = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(deg|grad|rad|turn)?$/i;

export const QUICK_ANSWER_COLOR_FORMATS = ['hex', 'rgb', 'hsl', 'hwb'] as const;
type ColorFormat = typeof QUICK_ANSWER_COLOR_FORMATS[number];
export type ColorFormats = Record<ColorFormat, string>;

const HUE_FACTORS = new Map([['deg', 1], ['grad', 0.9], ['rad', 180 / Math.PI], ['turn', 360]]);

function isColorInput(text: string): boolean {
  return /^#[\da-f]{0,8}$/i.test(text) ||
    /^(?:r|rg|h|hs|hw|(?:rgba?|hsla?|hwb)(?:\([\d.,%/+\-\sdegatrun]*\)?)?)$/i.test(text);
}

function readChannel(input: string, limit: number): number {
  if (!CHANNEL.test(input)) return NaN;
  const percent = input.endsWith('%');
  const raw = Number(percent ? input.slice(0, -1) : input);
  return raw <= (percent ? 100 : limit) ? (percent ? raw / 100 * limit : raw) : NaN;
}

function readComponents(content: string): string[] | null {
  const [channels, opacity, extra] = content.split('/').map((part) => part.trim());
  if (extra !== undefined || (opacity !== undefined && channels.includes(','))) return null;
  const components = channels.includes(',') ? channels.split(',').map((part) => part.trim()) : channels.split(/\s+/);
  if (opacity !== undefined) {
    if (components.length !== 3) return null;
    components.push(opacity);
  }
  if (components.length !== 3 && components.length !== 4) return null;
  return components;
}

function readHue(input: string): number {
  const match = HUE.exec(input);
  if (!match) return NaN;
  const degrees = Number(match[1]) * (HUE_FACTORS.get(match[2]?.toLowerCase() ?? 'deg') ?? 1);
  return (degrees % 360 + 360) % 360;
}

function readPercent(input: string): number {
  return input.endsWith('%') ? readChannel(input, 1) : NaN;
}

// HSL and HWB share the same hue sectors in sRGB. Each supplies its own
// chroma and minimum channel before the values are converted to bytes.
function rgbFromHue(hue: number, chroma: number, minimum: number): number[] {
  const sector = hue / 60;
  const middle = chroma * (1 - Math.abs(sector % 2 - 1));
  const channels = [
    [chroma, middle, 0], [middle, chroma, 0], [0, chroma, middle],
    [0, middle, chroma], [middle, 0, chroma], [chroma, 0, middle]
  ];
  return channels[Math.floor(sector)].map((channel) => (channel + minimum) * 255);
}

function readHueColor(format: 'hsl' | 'hwb', components: string[]): number[] | null {
  const [hue, first, second] = [readHue(components[0]), readPercent(components[1]), readPercent(components[2])];
  if (![hue, first, second].every(Number.isFinite)) return null;
  if (format === 'hsl') {
    const chroma = (1 - Math.abs(2 * second - 1)) * first;
    return rgbFromHue(hue, chroma, second - chroma / 2);
  }
  const sum = first + second;
  return sum >= 1 ? Array<number>(3).fill(first / sum * 255) : rgbFromHue(hue, 1 - sum, first);
}

function readFunctionalColor(format: 'rgb' | 'hsl' | 'hwb', content: string): number[] | null {
  const components = readComponents(content.trim());
  if (!components) return null;
  const channels = format === 'rgb' ? components.slice(0, 3).map((part) => readChannel(part, 255)) : readHueColor(format, components);
  if (!channels?.every(Number.isFinite)) return null;
  if (components.length === 3) return channels;
  const alpha = readChannel(components[3], 1);
  return Number.isFinite(alpha) ? [...channels, alpha] : null;
}

function readHex(hex: string): number[] | null {
  if (![3, 4, 6, 8].includes(hex.length)) return null;
  const expanded = hex.length < 5 ? hex.replace(/./g, '$&$&') : hex;
  const values = [...expanded.matchAll(/../g)].map(([pair]) => Number.parseInt(pair, 16));
  if (values.length === 4) values[3] /= 255;
  return values;
}

function byte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function describeColor(channels: number[], alpha: number | undefined): ColorFormats {
  const [red, green, blue] = channels.map((value) => value / 255);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (delta > 0) {
    const sector = max === red ? (green - blue) / delta : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
    hue = (sector * 60 + 360) % 360;
  }
  const twoDigits = (value: number) => Number(value.toFixed(2));
  const opacity = alpha === undefined ? '' : ` / ${Number(alpha.toFixed(3))}`;
  const hexBytes = alpha === undefined ? channels : [...channels, byte(alpha * 255)];
  const rgb = channels.join(', ');
  return {
    hex: `#${hexBytes.map((value) => value.toString(16).padStart(2, '0')).join('').toUpperCase()}`,
    rgb: alpha === undefined ? `rgb(${rgb})` : `rgba(${rgb}, ${Number(alpha.toFixed(3))})`,
    hsl: `hsl(${twoDigits(hue)} ${twoDigits(saturation * 100)}% ${twoDigits(lightness * 100)}%${opacity})`,
    hwb: `hwb(${twoDigits(hue)} ${twoDigits(min * 100)}% ${twoDigits((1 - max) * 100)}%${opacity})`
  };
}

function readColor(text: string): { formats: ColorFormats; inputFormat: ColorFormat } | null {
  const hex = HEX.exec(text);
  const functional = FUNCTION.exec(text);
  if (!hex && !functional) return null;
  const name = functional?.[1].toLowerCase();
  const format = name?.startsWith('rgb') ? 'rgb' : name?.startsWith('hsl') ? 'hsl' : 'hwb';
  const values = hex ? readHex(hex[1]) : functional && readFunctionalColor(format, functional[2]);
  if (!values) return null;
  return { formats: describeColor(values.slice(0, 3).map(byte), values[3]), inputFormat: hex ? 'hex' : format };
}

export { isColorInput, readColor };
