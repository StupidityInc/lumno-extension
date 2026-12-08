import { isColorInput, readColor } from './quick-answer-colors';
import { findElements, isElementInput } from './quick-answer-elements';
import { convertUnits, isUnitInput, type UnitPreference } from './quick-answer-units';

type QuickAnswerKind = 'calculator' | 'color' | 'units' | 'element';
type QuickAnswerOptions = Readonly<Record<QuickAnswerKind, boolean>>;
type QuickAnswer =
  | { kind: 'calculator'; value: string }
  | { kind: 'color'; value: string; color: NonNullable<ReturnType<typeof readColor>> }
  | { kind: 'units'; value: string; source: string; values: string[]; explicitTarget: boolean }
  | { kind: 'element'; value: string; elements: ReturnType<typeof findElements> };

const MAX_INPUT_LENGTH = 128;
const NUMBER_TOKEN = /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/;
const MATH_TOKEN = /(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d*)?|sqrt|abs|pi|[π.()+\-*/%^]/g;

function readMathTokens(text: string): string[] | null {
  const normalized = text.toLowerCase().replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-');
  if (!/[\dπ.()+\-*/%^]/.test(normalized)) return null;
  const tokens = normalized.match(MATH_TOKEN) ?? [];
  return tokens.join('') === normalized.replace(/\s+/g, '') ? tokens : null;
}

// Recognize partial inputs as well, so autocomplete keeps a calculation or
// conversion local while the person is still typing it.
function classifyQuickAnswer(text: string, options: QuickAnswerOptions): QuickAnswerKind | null {
  if (!text || text.length > MAX_INPUT_LENGTH) return null;
  if (options.color && isColorInput(text)) return 'color';
  if (options.element && isElementInput(text)) return 'element';
  if (options.calculator && readMathTokens(text)) return 'calculator';
  return options.units && isUnitInput(text) ? 'units' : null;
}

// The input length bounds the recursion of this arithmetic grammar.
function calculate(text: string): number {
  const tokens = readMathTokens(text) ?? [];
  if (!tokens.length) return NaN;
  let index = 0;
  const hasOperation = tokens.length !== 1 || /[eπ]/.test(tokens[0]);

  function primary(): number {
    const token = tokens[index++];
    if (token === 'pi' || token === 'π') return Math.PI;
    if (token === '(' || token === 'sqrt' || token === 'abs') {
      if (token !== '(' && tokens[index++] !== '(') return NaN;
      const value = sum();
      if (tokens[index++] !== ')') return NaN;
      return token === 'sqrt' ? Math.sqrt(value) : token === 'abs' ? Math.abs(value) : value;
    }
    if (!token || !NUMBER_TOKEN.test(token)) return NaN;
    const value = Number(token);
    return Number.isFinite(value) ? value : NaN;
  }

  // The exponent may itself have a sign or a power. A leading sign applies
  // after exponentiation, so -2^2 is -(2^2).
  function operand(): number {
    if (tokens[index] === '+') {
      index++;
      return operand();
    }
    if (tokens[index] === '-') {
      index++;
      return -operand();
    }
    const base = primary();
    if (tokens[index] !== '^') return base;
    index++;
    const exponent = operand();
    if (!Number.isFinite(base) || !Number.isFinite(exponent)) return NaN;
    const value = base ** exponent;
    return Number.isFinite(value) ? value : NaN;
  }

  function product(): number {
    let value = operand();
    for (;;) {
      const operator = tokens[index];
      if (operator !== '*' && operator !== '/' && operator !== '%') return value;
      index++;
      const right = operand();
      value = operator === '*' ? value * right : operator === '/' ? value / right : value % right;
      if (!Number.isFinite(value)) return NaN;
    }
  }

  function sum(): number {
    let value = product();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index++];
      const right = product();
      value = operator === '+' ? value + right : value - right;
      if (!Number.isFinite(value)) return NaN;
    }
    return value;
  }

  const result = sum();
  return hasOperation && index === tokens.length ? result : NaN;
}

function getQuickAnswer(input: string, options: QuickAnswerOptions, unitPreference: UnitPreference = 'automatic'): QuickAnswer | null {
  const text = input.trim();
  const kind = classifyQuickAnswer(text, options);
  if (kind === 'calculator') {
    const value = calculate(text);
    return Number.isFinite(value) ? { kind, value: Number(value.toPrecision(12)).toString() } : null;
  }
  if (kind === 'color') {
    const color = readColor(text);
    return color ? { kind, value: color.formats.hex, color } : null;
  }
  if (kind === 'units') {
    const conversion = convertUnits(text, unitPreference);
    return conversion ? { kind, value: conversion.values[0], ...conversion } : null;
  }
  if (kind === 'element') {
    const elements = findElements(text);
    const first = elements[0];
    return first ? { kind, value: `#${first.number} · ${first.symbol} · ${first.name}`, elements } : null;
  }
  return null;
}

export { classifyQuickAnswer, getQuickAnswer };
export type { QuickAnswer, QuickAnswerOptions };
