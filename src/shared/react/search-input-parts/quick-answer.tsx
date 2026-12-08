import { useId, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { QUICK_ANSWER_COLOR_FORMATS } from '../../../domain/search/quick-answer-colors';
import { getQuickAnswer, type QuickAnswer } from '../../../domain/search/quick-answers';
import { motionEffectsEnabled } from '../../../domain/settings/appearance';
import {
  forkFeaturesEnabled, quickAnswerAutoDetails, quickAnswerCalculator, quickAnswerColor, quickAnswerColorPreview,
  quickAnswerElement, quickAnswerSize, quickAnswerUnitPreference, quickAnswerUnits
} from '../../../domain/settings/fork';
import type { SettingsStore } from '../../../platform/settings-store';
import type { SearchQuery } from '../../search-panel/search-query';
import type { Store } from '../../state/store';
import { useSetting } from '../use-setting';
import { useStore } from '../use-store';
import { RemixIcon } from '../remix-icon';
import type { ModeMenuStore } from '../search/mode-menu';

export interface QuickAnswerConfig {
  settings: Pick<SettingsStore, 'subscribe' | 'getStored' | 'include'>;
  query: Pick<SearchQuery, 'store'>;
  mode: Pick<Store<{ site: unknown; local: unknown; openTabs: boolean }>, 'getSnapshot' | 'subscribe'>;
  detailsHost: HTMLElement;
  t(key: string, fallback: string): string;
}

type DisplayFormat = ReturnType<typeof quickAnswerColorPreview.parse>;

function QuickAnswerValue({ answer, colorPreview }: { answer: QuickAnswer; colorPreview: DisplayFormat }) {
  const value = answer.kind === 'color'
    ? answer.color.formats[colorPreview === 'input' ? answer.color.inputFormat : colorPreview]
    : answer.value;
  return (
    <output className="x-lumno-quick-answer__output" data-quick-answer={answer.kind}>
      {answer.kind === 'color' && <span aria-hidden="true" className="x-lumno-quick-answer__swatch" style={{ backgroundColor: answer.value }} />}
      <span className="x-lumno-quick-answer__value">{answer.kind === 'calculator' || answer.kind === 'units' ? `= ${value}` : value}</span>
    </output>
  );
}

function AnswerDetails({ answer, t }: { answer: Exclude<QuickAnswer, { kind: 'calculator' }>; t: QuickAnswerConfig['t'] }) {
  if (answer.kind === 'units') {
    return <dl className="x-lumno-quick-answer__list" dir="ltr">
      <dt>{answer.source}</dt>
      {answer.values.map((value) => <dd key={value}>{value}</dd>)}
    </dl>;
  }
  if (answer.kind === 'color') {
    return <div className="x-lumno-quick-answer__color-details" dir="ltr">
      <div aria-hidden="true" className="x-lumno-quick-answer__sample">
        <span style={{ backgroundColor: answer.value }} />
      </div>
      <dl className="x-lumno-quick-answer__formats">
        {QUICK_ANSWER_COLOR_FORMATS.map((format) => <div key={format}>
          <dt>{format.toUpperCase()}</dt><dd>{answer.color.formats[format]}</dd>
        </div>)}
      </dl>
    </div>;
  }
  return <table className="x-lumno-quick-answer__elements" dir="ltr">
    <thead><tr><th scope="col">{t('search_quick_answer_element', 'Element')}</th><th scope="col">{t('search_quick_answer_atomic_number', 'Atomic number')}</th></tr></thead>
    <tbody>{answer.elements.map(({ symbol, name, number }) => <tr key={symbol}>
      <td><strong>{symbol}</strong> {name}</td><td>{number}</td>
    </tr>)}</tbody>
  </table>;
}

function ExpandableAnswer({ answer, config, size, colorPreview, autoDetails }: {
  answer: Exclude<QuickAnswer, { kind: 'calculator' }>;
  config: QuickAnswerConfig;
  size: ReturnType<typeof quickAnswerSize.parse>;
  colorPreview: DisplayFormat;
  autoDetails: boolean;
}) {
  const [open, setOpen] = useState(autoDetails);
  const panelId = useId();
  return <>
    <button type="button" className="x-lumno-quick-answer__summary" data-quick-answer-details=""
      aria-expanded={open} aria-controls={open ? panelId : undefined}
      title={config.t('search_quick_answer_details', 'Quick answer details')}
      onClick={() => setOpen(!open)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
      }}>
      <QuickAnswerValue answer={answer} colorPreview={colorPreview} />
      <RemixIcon name="ri-arrow-down-s-line" size={14} />
    </button>
    {open && createPortal(
      <div className="x-lumno-quick-answer__panel" data-kind={answer.kind} data-size={size} id={panelId} key={size}>
        <AnswerDetails answer={answer} t={config.t} />
      </div>,
      config.detailsHost
    )}
  </>;
}

export function QuickAnswerPreview({ config, menu }: { config: QuickAnswerConfig; menu: ModeMenuStore }) {
  const { settings, query, mode } = config;
  const { raw } = useStore(query.store);
  const { site, local, openTabs } = useSyncExternalStore(mode.subscribe, mode.getSnapshot);
  const { model: menuModel } = useStore(menu);
  const enabled = useSetting(settings, forkFeaturesEnabled);
  const calculator = useSetting(settings, quickAnswerCalculator);
  const color = useSetting(settings, quickAnswerColor);
  const units = useSetting(settings, quickAnswerUnits);
  const unitPreference = useSetting(settings, quickAnswerUnitPreference);
  const element = useSetting(settings, quickAnswerElement);
  const size = useSetting(settings, quickAnswerSize);
  const colorPreview = useSetting(settings, quickAnswerColorPreview);
  const autoDetails = useSetting(settings, quickAnswerAutoDetails);
  const motion = useSetting(settings, motionEffectsEnabled);
  if (!enabled || site || local || openTabs || menuModel.open) return null;

  const answer = getQuickAnswer(raw, { calculator, color, units, element }, unitPreference);
  if (!answer) return null;
  const canAutoOpen = answer.kind !== 'units' || answer.explicitTarget;
  return (
    <div className="x-lumno-quick-answer" data-size={size} data-motion={motion ? 'true' : undefined} dir="ltr">
      {answer.kind === 'calculator'
        ? <QuickAnswerValue answer={answer} colorPreview={colorPreview} />
        : <ExpandableAnswer key={`${answer.kind}:${canAutoOpen}:${autoDetails}`} answer={answer} config={config}
          size={size} colorPreview={colorPreview} autoDetails={canAutoOpen && autoDetails} />}
    </div>
  );
}
