import { isColorInput, readColor } from './quick-answer-colors';
import { findElements, isElementInput } from './quick-answer-elements';
import { convertUnits, isUnitInput } from './quick-answer-units';

type QuickAnswerKind = 'calculator' | 'color' | 'units' | 'element';
type QuickAnswerOptions = Readonly<Record<QuickAnswerKind, boolean>>;
type QuickAnswer =
  | { kind: 'calculator'; value: string }
  | { kind: 'color'; value: string; color: NonNullable<ReturnType<typeof readColor>> }
  | { kind: 'units'; value: string; source: string; values: string[] }
  | { kind: 'element'; value: string; elements: ReturnType<typeof findElements> };

const MAX_INPUT_LENGTH = 128;
const NUMBER_TOKEN = /^(?:\d+(?:\.\d*)?|\.\d+)$/;
const MATH_TOKEN = /\d+(?:\.\d*)?|\.\d+|[()+\-*/%]/g;

function normalizeMath(text: string): string {
  return text.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-');
}

// Recognize partial inputs as well, so autocomplete keeps a calculation or
// conversion local while the person is still typing it.
function classifyQuickAnswer(text: string, options: QuickAnswerOptions): QuickAnswerKind | null {
  if (!text || text.length > MAX_INPUT_LENGTH) return null;
  if (options.color && isColorInput(text)) return 'color';
  if (options.element && isElementInput(text)) return 'element';
  if (options.calculator && /^[\d\s.()+\-*/%×÷−]+$/.test(text)) return 'calculator';
  return options.units && isUnitInput(text) ? 'units' : null;
}

// This grammar accepts only numeric literals, parentheses and arithmetic
// operators. The input length also bounds the recursion in nested operands.
function calculate(text: string): number {
  const compact = normalizeMath(text).replace(/\s+/g, ' ');
  const tokens = compact.match(MATH_TOKEN) ?? [];
  if (tokens.join('') !== compact.replaceAll(' ', '')) return NaN;
  let index = 0;
  let hasOperation = false;

  function operand(): number {
    const token = tokens[index++];
    if (token === '+') return operand();
    if (token === '-') return -operand();
    if (token === '(') {
      const value = sum();
      return tokens[index++] === ')' ? value : NaN;
    }
    return token && NUMBER_TOKEN.test(token) ? Number(token) : NaN;
  }

  function product(): number {
    let value = operand();
    for (;;) {
      const operator = tokens[index];
      if (operator !== '*' && operator !== '/' && operator !== '%') return value;
      index++;
      const right = operand();
      hasOperation = true;
      value = operator === '*' ? value * right : operator === '/' ? value / right : value % right;
      if (!Number.isFinite(value)) return NaN;
    }
  }

  function sum(): number {
    let value = product();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index++];
      const right = product();
      hasOperation = true;
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  const result = sum();
  return hasOperation && index === tokens.length ? result : NaN;
}

function getQuickAnswer(input: string, options: QuickAnswerOptions): QuickAnswer | null {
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
    const conversion = convertUnits(text);
    return conversion ? { kind, value: conversion.values[0], ...conversion } : null;
  }
  if (kind === 'element') {
    const elements = findElements(text);
    const first = elements[0];
    return first ? { kind, value: `${first.symbol} · ${first.name}`, elements } : null;
  }
  return null;
}

export { classifyQuickAnswer, getQuickAnswer };
export type { QuickAnswer, QuickAnswerOptions };
