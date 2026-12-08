import { useRef, type KeyboardEvent } from 'react';
import { useSegmentedIndicator } from '../../shared/react/segmented-indicator';
import { queryHtmlTags } from '../../shared/dom-lookup';
import type { RemixIconName } from '../../shared/ui/remix-icon';
import { RemixIcon } from '../../shared/react/remix-icon';

export interface SegmentedControlItemModel {
  disabledReason?: string;
  iconName?: RemixIconName;
  label: string;
  labelKey: string;
  value: string;
}

export interface SegmentedControlSelectModel {
  id: string;
}

export interface SegmentedControlRenderModel {
  activeValue: string;
  dataAttribute: `data-${string}`;
  disabled?: boolean;
  items: SegmentedControlItemModel[];
  select?: SegmentedControlSelectModel;
}

export function SegmentedControl({
  model,
  onSelect
}: {
  model: SegmentedControlRenderModel;
  onSelect(value: string): void;
}) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const enabledItems = model.items.filter((item) => !item.disabledReason);
  const tabStopValue = enabledItems.find((item) => item.value === model.activeValue)?.value ?? enabledItems[0]?.value;
  const itemSignature = model.items
    .map((item) => `${item.value}\u0000${item.label}`)
    .join('\u0001');

  useSegmentedIndicator(
    indicatorRef,
    `${model.activeValue}\u0002${model.dataAttribute}\u0002${itemSignature}`
  );

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentValue: string
  ) => {
    if (model.disabled || enabledItems.length < 2) {
      return;
    }
    // Radio group keys: arrows move the selection, wrapping; Home/End jump.
    const { key } = event;
    const step = key === 'ArrowRight' || key === 'ArrowDown'
      ? 1
      : key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0;
    if (!step && key !== 'Home' && key !== 'End') {
      return;
    }
    event.preventDefault();
    const currentIndex = enabledItems.findIndex((item) => item.value === currentValue);
    const nextIndex = key === 'Home'
      ? 0
      : key === 'End'
        ? enabledItems.length - 1
        : (currentIndex + step + enabledItems.length) % enabledItems.length;
    const nextItem = enabledItems[nextIndex];
    const buttonGroup = event.currentTarget.parentElement;
    onSelect(nextItem.value);
    window.requestAnimationFrame(() => {
      const buttons = (buttonGroup ? queryHtmlTags(buttonGroup, `button[${model.dataAttribute}]`, 'button') : []);
      buttons.find((button) => button.getAttribute(model.dataAttribute) === nextItem.value)?.focus();
    });
  };

  return (
    <>
      <span
        aria-hidden="true"
        className="_x_extension_theme_indicator_2024_unique_"
        data-ready="false"
        ref={indicatorRef}
      />
      {model.items.map((item) => {
        const active = item.value === model.activeValue;
        const dataProps = {
          [model.dataAttribute]: item.value
        };
        return (
          <button
            {...dataProps}
            aria-checked={active}
            className="_x_extension_theme_option_2024_unique_"
            data-active={active ? 'true' : 'false'}
            data-permission-blocked={item.disabledReason ? 'true' : undefined}
            disabled={model.disabled || Boolean(item.disabledReason)}
            key={item.value}
            onClick={() => onSelect(item.value)}
            onKeyDown={(event) => handleKeyDown(event, item.value)}
            role="radio"
            tabIndex={item.value === tabStopValue ? 0 : -1}
            title={item.disabledReason}
            type="button"
          >
            {item.iconName ? <RemixIcon name={item.iconName} /> : null}
            <span data-i18n={item.labelKey}>{item.label}</span>
          </button>
        );
      })}
      {model.select ? (
        <select
          aria-hidden="true"
          className="_x_extension_select_2024_unique_"
          id={model.select.id}
          onChange={(event) => onSelect(event.currentTarget.value)}
          disabled={model.disabled}
          style={{ display: 'none' }}
          tabIndex={-1}
          value={model.activeValue}
        >
          {model.items.map((item) => (
            <option data-i18n={item.labelKey} disabled={Boolean(item.disabledReason)} key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      ) : null}
    </>
  );
}
