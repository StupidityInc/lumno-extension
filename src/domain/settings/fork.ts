import { defineSetting } from './define';
import type { Setting } from './define';
import type { QuickAnswerOptions } from '../search/quick-answers';
import { QUICK_ANSWER_COLOR_FORMATS } from '../search/quick-answer-colors';
import { UNIT_PREFERENCES } from '../search/quick-answer-units';
import { flag, oneOf } from './schema';

export const forkFeaturesEnabled = defineSetting({
  key: '_x_extension_fork_features_enabled_2026_unique_',
  area: 'device',
  schema: flag(true)
});

export const quickAnswerCalculator = defineSetting({
  key: '_x_extension_quick_answer_calculator_2026_unique_', area: 'device', schema: flag(false)
});

export const quickAnswerColor = defineSetting({
  key: '_x_extension_quick_answer_color_2026_unique_', area: 'device', schema: flag(false)
});

// Keep the original length conversion opt-in for the expanded converter.
export const quickAnswerUnits = defineSetting({
  key: '_x_extension_quick_answer_distance_2026_unique_', area: 'device', schema: flag(false)
});

export const quickAnswerElement = defineSetting({
  key: '_x_extension_quick_answer_element_2026_unique_', area: 'device', schema: flag(false)
});

export const QUICK_ANSWER_SIZES = ['small', 'large'] as const;
export const quickAnswerSize = defineSetting({
  key: '_x_extension_quick_answer_size_2026_unique_', area: 'device', schema: oneOf(QUICK_ANSWER_SIZES, 'small')
});

export const QUICK_ANSWER_COLOR_PREVIEWS = ['input', ...QUICK_ANSWER_COLOR_FORMATS] as const;
export const quickAnswerColorPreview = defineSetting({
  key: '_x_extension_quick_answer_color_preview_2026_unique_', area: 'device', schema: oneOf(QUICK_ANSWER_COLOR_PREVIEWS, 'hex')
});

export const quickAnswerAutoDetails = defineSetting({
  key: '_x_extension_quick_answer_auto_details_2026_unique_', area: 'device', schema: flag(false)
});

export const quickAnswerUnitPreference = defineSetting({
  key: '_x_extension_quick_answer_unit_preference_2026_unique_', area: 'device', schema: oneOf(UNIT_PREFERENCES, 'automatic')
});

export const QUICK_ANSWER_ELEMENT_MASS_UNITS = ['g/mol', 'u'] as const;
export const quickAnswerElementMassUnit = defineSetting({
  key: '_x_extension_quick_answer_element_mass_unit_2026_unique_', area: 'device', schema: oneOf(QUICK_ANSWER_ELEMENT_MASS_UNITS, 'g/mol')
});

export const QUICK_ANSWER_SETTINGS = [quickAnswerCalculator, quickAnswerColor, quickAnswerUnits, quickAnswerElement] as const;

export function getQuickAnswerOptions(settings: { get<T>(setting: Setting<T>): T }): QuickAnswerOptions {
  const enabled = settings.get(forkFeaturesEnabled);
  return {
    calculator: enabled && settings.get(quickAnswerCalculator),
    color: enabled && settings.get(quickAnswerColor),
    units: enabled && settings.get(quickAnswerUnits),
    element: enabled && settings.get(quickAnswerElement)
  };
}
