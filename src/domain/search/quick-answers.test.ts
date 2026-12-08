import { describe, expect, it } from 'vitest';
import { classifyQuickAnswer, getQuickAnswer } from './quick-answers';

const enabled = { calculator: true, color: true, units: true, element: true };

describe('quick answers', () => {
  it.each([
    ['(6 * 9) + 1', '55'],
    ['1 + 2 × (3 − -4)', '15'],
    ['.1 + 0.2', '0.3'],
    ['13 % 5', '3'],
    ['2^3^2', '512'],
    ['-2^2', '-4'],
    ['(-2)^2', '4'],
    ['2^-3', '0.125'],
    ['sqrt(3^2 + 4^2) + abs(-2)', '7'],
    ['2 * π', '6.28318530718'],
    ['2E3 + 1e-2', '2000.01']
  ])('calculates %s', (query, value) => {
    expect(getQuickAnswer(query, enabled)).toEqual({ kind: 'calculator', value });
  });

  it.each([
    '2*(3+4', '1/(1/0)', '1 + 2 3', '2**4', '123', '2 + alert(1)', '9'.repeat(129),
    '2^', '2^+^3', 'sqrt(-1)^0', '1 / 2^1024', '1e999^0', 'sqrt 4', 'pi', '2e+'
  ])('leaves %s without an answer', (query) => {
    expect(getQuickAnswer(query, enabled)).toBeNull();
  });

  it('converts complete hexadecimal and RGB colors and validates channels', () => {
    expect(getQuickAnswer('#abc', enabled)).toMatchObject({ kind: 'color', value: '#AABBCC', color: { formats: { rgb: 'rgb(170, 187, 204)' } } });
    expect(getQuickAnswer('#12345678', enabled)).toMatchObject({ kind: 'color', value: '#12345678' });
    expect(getQuickAnswer('rgb(52, 211, 153)', enabled)).toMatchObject({ kind: 'color', value: '#34D399' });
    expect(getQuickAnswer('rgb(100% 50% 0% / 50%)', enabled)).toMatchObject({ kind: 'color', value: '#FF800080', color: { formats: { rgb: 'rgba(255, 128, 0, 0.5)' } } });
    expect(getQuickAnswer('rgba(255, 0, 0, .5)', enabled)).toMatchObject({ kind: 'color', value: '#FF000080' });
    expect(getQuickAnswer('rgb(256, 0, 0)', enabled)).toBeNull();
    expect(getQuickAnswer('#ab', enabled)).toBeNull();
    expect(getQuickAnswer('#fff; color: red', enabled)).toBeNull();
  });

  it('converts HSL and HWB with hue units and opacity', () => {
    expect(getQuickAnswer('hsl(1turn 100% 50%)', enabled)).toMatchObject({ value: '#FF0000', color: { inputFormat: 'hsl', formats: { hwb: 'hwb(0 0% 0%)' } } });
    expect(getQuickAnswer('hsla(-120deg, 100%, 50%, .5)', enabled)).toMatchObject({ value: '#0000FF80', color: { formats: { hsl: 'hsl(240 100% 50% / 0.5)' } } });
    expect(getQuickAnswer('hwb(120 0% 0%)', enabled)).toMatchObject({ value: '#00FF00', color: { inputFormat: 'hwb' } });
    expect(getQuickAnswer('hwb(90 60% 60% / 50%)', enabled)).toMatchObject({ value: '#80808080' });
    expect(getQuickAnswer('hsl(180 110% 50%)', enabled)).toBeNull();
    expect(classifyQuickAnswer('hsl(180deg 50%', enabled)).toBe('color');
    expect(classifyQuickAnswer('hardware search', enabled)).toBeNull();
  });

  it.each([
    ['12 IN to ft', '1 ft'], ['32°F to °C', '0 °C'], ['2 lb to kg', '0.907185 kg'], ['1 gal to L', '3.78541 L'],
    ['2h to min', '120 min'], ['60 mph to km/h', '96.5606 km/h']
  ])('converts %s', (query, value) => {
    expect(getQuickAnswer(query, enabled, 'metric')).toMatchObject({ kind: 'units', value, explicitTarget: true });
  });

  it('chooses the default target from the source unit and preferred system', () => {
    expect(getQuickAnswer('5 km', enabled)).toMatchObject({ value: '3.10686 mi', explicitTarget: false });
    expect(getQuickAnswer('5 km to', enabled)).toMatchObject({ value: '3.10686 mi', explicitTarget: false });
    expect(getQuickAnswer('5 km', enabled, 'metric')).toMatchObject({ value: '5000 m' });
    expect(getQuickAnswer('20 C', enabled, 'us')).toMatchObject({ value: '68 °F' });
    expect(getQuickAnswer('2 h', enabled, 'us')).toMatchObject({ value: '120 min' });
  });

  it('offers equivalents from the same group and handles incomplete inputs', () => {
    expect(getQuickAnswer('5km', enabled)).toMatchObject({ kind: 'units', source: '5 km', values: expect.arrayContaining(['3.10686 mi', '5000 m']) });
    expect(getQuickAnswer('5 kg to ft', enabled)).toBeNull();
    const partials = ['(6 *', '#a', '5 km t', 'rgb(12,', 'element'];
    expect(partials.map((query) => classifyQuickAnswer(query, enabled))).toEqual(['calculator', 'color', 'units', 'color', 'element']);
    expect(partials.every((query) => getQuickAnswer(query, enabled) === null)).toBe(true);
    expect(classifyQuickAnswer('5 books to read', enabled)).toBeNull();
  });

  it('finds elements by symbol, number or name prefix once the keyword is typed', () => {
    const iron = { symbol: 'Fe', name: 'Iron', number: 26, atomicWeight: '55.845', phase: 'solid' };
    for (const query of ['element Fe', 'element 26', 'element iro']) {
      expect(getQuickAnswer(query, enabled)).toEqual({ kind: 'element', value: '#26 · Fe · Iron', elements: [iron] });
    }
    expect(getQuickAnswer('element Ir', enabled)).toMatchObject({ kind: 'element', value: '#77 · Ir · Iridium' });
    expect(getQuickAnswer('element 1', enabled)).toMatchObject({
      kind: 'element', value: '#1 · H · Hydrogen', elements: [{ number: 1, atomicWeight: '1.0080', phase: 'gas' }]
    });
    expect(getQuickAnswer('element aluminum', enabled)).toMatchObject({ elements: [{ number: 13 }] });
    expect(getQuickAnswer('element ch', enabled)).toMatchObject({ elements: [{ number: 17 }, { number: 24 }] });
    expect(getQuickAnswer('element bromine', enabled)).toMatchObject({ elements: [{ number: 35, phase: 'liquid' }] });
    expect(getQuickAnswer('element 118', enabled)).toMatchObject({
      value: '#118 · Og · Oganesson', elements: [{ number: 118, atomicWeight: null, phase: null }]
    });
    expect(getQuickAnswer('element 119', enabled)).toBeNull();
    expect(getQuickAnswer('Fe', enabled)).toBeNull();
  });

  it('recognizes only enabled answer types', () => {
    const calculatorOnly = { calculator: true, color: false, units: false, element: false };
    expect(classifyQuickAnswer('#abc', calculatorOnly)).toBeNull();
    expect(classifyQuickAnswer('5 km to mi', calculatorOnly)).toBeNull();
    for (const query of ['2+2', '2^', 'sqrt(1e-']) {
      expect(classifyQuickAnswer(query, calculatorOnly)).toBe('calculator');
    }
    expect(classifyQuickAnswer('raspberry pi', calculatorOnly)).toBeNull();
  });
});
