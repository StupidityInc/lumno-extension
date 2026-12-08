import { UNIT_PREFERENCES } from '../../../domain/search/quick-answer-units';
import {
  forkFeaturesEnabled, QUICK_ANSWER_COLOR_PREVIEWS, QUICK_ANSWER_ELEMENT_MASS_UNITS, QUICK_ANSWER_SIZES,
  quickAnswerAutoDetails, quickAnswerCalculator, quickAnswerColor, quickAnswerColorPreview, quickAnswerElement,
  quickAnswerElementMassUnit, quickAnswerSize, quickAnswerUnitPreference, quickAnswerUnits
} from '../../../domain/settings/fork';
import { useSetting } from '../../../shared/react/use-setting';
import { useMessages, useOptionsPage } from '../../app/context';
import { saveSetting } from '../../app/save-setting';
import { SettingBadge, SettingTitle, SettingToggleRow } from '../../react/setting-rows';
import { SettingSelect } from '../../react/select-control';

export function QuickAnswersSection() {
  const { settingsStore, getViewportTopInset } = useOptionsPage();
  const t = useMessages();
  const enabled = useSetting(settingsStore, forkFeaturesEnabled);
  const size = useSetting(settingsStore, quickAnswerSize);
  const colorPreview = useSetting(settingsStore, quickAnswerColorPreview);
  const colorsEnabled = useSetting(settingsStore, quickAnswerColor);
  const unitsEnabled = useSetting(settingsStore, quickAnswerUnits);
  const unitPreference = useSetting(settingsStore, quickAnswerUnitPreference);
  const elementsEnabled = useSetting(settingsStore, quickAnswerElement);
  const elementMassUnit = useSetting(settingsStore, quickAnswerElementMassUnit);
  const unitLabels = {
    automatic: t('settings_quick_answers_default_units_automatic', 'Automatic'),
    metric: t('settings_quick_answers_default_units_metric', 'Metric'),
    us: t('settings_quick_answers_default_units_us', 'US customary')
  };
  const sizeLabels = {
    small: t('settings_quick_answers_size_small', 'Small'),
    large: t('settings_quick_answers_size_large', 'Large')
  };
  const rows = [
    {
      setting: quickAnswerCalculator,
      checked: useSetting(settingsStore, quickAnswerCalculator),
      title: t('settings_quick_answers_calculator', 'Calculator'),
      description: t('settings_quick_answers_calculator_help', 'Try sqrt(3^2 + 4^2).')
    },
    {
      setting: quickAnswerColor,
      checked: colorsEnabled,
      title: t('settings_quick_answers_color', 'Color previews'),
      description: t('settings_quick_answers_color_help', 'Try #34D399, rgb(52, 211, 153), or hsl(158 64% 52%). Open the swatch to compare formats.')
    },
    {
      setting: quickAnswerUnits,
      checked: unitsEnabled,
      title: t('settings_quick_answers_units', 'Unit conversions'),
      description: t('settings_quick_answers_units_help', 'Convert length, temperature, mass, volume, speed, and time. Try 5 km or 72 F to C.')
    },
    {
      setting: quickAnswerElement,
      checked: elementsEnabled,
      title: t('settings_quick_answers_element', 'Element lookup'),
      description: t('settings_quick_answers_element_help', 'Type element Fe, element oxygen, or element 26. Open the details for mass and phase.')
    },
    {
      setting: quickAnswerAutoDetails,
      checked: useSetting(settingsStore, quickAnswerAutoDetails),
      title: t('settings_quick_answers_auto_details', 'Open details automatically'),
      description: t('settings_quick_answers_auto_details_help', 'Show color formats, explicit unit conversions, and element details while typing. Open default conversions manually.')
    }
  ];

  return (
    <section aria-labelledby="lumno-quick-answers-title">
      <p className="_x_extension_setting_title_2024_unique_" id="lumno-quick-answers-title">
        {t('settings_quick_answers_title', 'Quick answers')} <SettingBadge label={t('settings_fork_badge', 'Fork')} />
      </p>
      <p className="_x_extension_setting_desc_2024_unique_">
        {t('settings_quick_answers_help', 'Show answers as you type in Lumno. Quick answers run on this device.')}
      </p>
      {rows.map(({ setting, checked, title, description }) => <SettingToggleRow
        key={setting.key}
        model={{ title, description, toggle: { id: setting.key, checked, disabled: !enabled, ariaLabel: title } }}
        onChange={(next) => saveSetting(settingsStore, setting, next)}
      />)}
      <div className="_x_extension_setting_row_2024_unique_ _x_extension_setting_row_compact_2024_unique_">
        <SettingTitle id="lumno-quick-answer-size-title" title={t('settings_quick_answers_size', 'Preview size')} />
        <SettingSelect model={{
          id: quickAnswerSize.key,
          labelledBy: 'lumno-quick-answer-size-title',
          disabled: !enabled,
          value: size,
          items: QUICK_ANSWER_SIZES.map((value) => ({ value, label: sizeLabels[value], labelKey: `settings_quick_answers_size_${value}` }))
        }} options={{
          getViewportTopInset,
          onSelect: (value) => saveSetting(settingsStore, quickAnswerSize, quickAnswerSize.parse(value))
        }} />
      </div>
      <div className="_x_extension_setting_row_2024_unique_ _x_extension_setting_row_compact_2024_unique_">
        <SettingTitle id="lumno-quick-answer-color-title" title={t('settings_quick_answers_color_format', 'Color format beside input')} />
        <SettingSelect model={{
          id: quickAnswerColorPreview.key,
          labelledBy: 'lumno-quick-answer-color-title',
          disabled: !enabled || !colorsEnabled,
          value: colorPreview,
          items: QUICK_ANSWER_COLOR_PREVIEWS.map((value) => ({
            value,
            label: value === 'input' ? t('settings_quick_answers_color_format_input', 'Match input') : value.toUpperCase(),
            labelKey: value === 'input' ? 'settings_quick_answers_color_format_input' : ''
          }))
        }} options={{
          getViewportTopInset,
          onSelect: (value) => saveSetting(settingsStore, quickAnswerColorPreview, quickAnswerColorPreview.parse(value))
        }} />
      </div>
      <div className="_x_extension_setting_row_2024_unique_ _x_extension_setting_row_compact_2024_unique_">
        <SettingTitle id="lumno-quick-answer-unit-title" title={t('settings_quick_answers_default_units', 'Default unit system')} />
        <SettingSelect model={{
          id: quickAnswerUnitPreference.key,
          labelledBy: 'lumno-quick-answer-unit-title',
          disabled: !enabled || !unitsEnabled,
          value: unitPreference,
          items: UNIT_PREFERENCES.map((value) => ({ value, label: unitLabels[value], labelKey: `settings_quick_answers_default_units_${value}` }))
        }} options={{
          getViewportTopInset,
          onSelect: (value) => saveSetting(settingsStore, quickAnswerUnitPreference, quickAnswerUnitPreference.parse(value))
        }} />
      </div>
      <div className="_x_extension_setting_row_2024_unique_ _x_extension_setting_row_compact_2024_unique_">
        <SettingTitle id="lumno-quick-answer-element-mass-title" title={t('settings_quick_answers_element_mass_unit', 'Element mass unit')} />
        <SettingSelect model={{
          id: quickAnswerElementMassUnit.key,
          labelledBy: 'lumno-quick-answer-element-mass-title',
          disabled: !enabled || !elementsEnabled,
          value: elementMassUnit,
          items: QUICK_ANSWER_ELEMENT_MASS_UNITS.map((value) => ({ value, label: value, labelKey: '' }))
        }} options={{
          getViewportTopInset,
          onSelect: (value) => saveSetting(settingsStore, quickAnswerElementMassUnit, quickAnswerElementMassUnit.parse(value))
        }} />
      </div>
    </section>
  );
}
