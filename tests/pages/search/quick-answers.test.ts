import { describe, expect, it, vi } from 'vitest';
import {
  forkFeaturesEnabled, quickAnswerAutoDetails, quickAnswerCalculator, quickAnswerColor, quickAnswerColorPreview,
  quickAnswerElement, quickAnswerElementMassUnit, quickAnswerSize, quickAnswerUnitPreference, quickAnswerUnits
} from '../../../src/domain/settings/fork';
import { SURFACES, openSearchSurface } from './surfaces';

describe.each(SURFACES)('%s quick answers', (name) => {
  it('previews local answers beside the field without replacing typed text', async () => {
    const surface = await openSearchSurface(name, { local: {
      [quickAnswerCalculator.key]: true, [quickAnswerColor.key]: true, [quickAnswerUnits.key]: true
    } });
    const answer = () => surface.root().querySelector('output[data-quick-answer]');

    await surface.type('(6 * 9) + 1');
    await surface.waitFor(() => answer()?.textContent === '= 55', 'The result did not appear beside the input');
    expect(surface.input().value).toBe('(6 * 9) + 1');

    await surface.type('#abc');
    expect(answer()?.textContent).toBe('#AABBCC');
    expect(answer()?.querySelector('.x-lumno-quick-answer__swatch')).not.toBeNull();

    await surface.type('5 km to mi');
    expect(answer()?.textContent).toBe('= 3.10686 mi');
    await surface.type('relevant news');
    expect(answer()).toBeNull();
  });

  it('opens conversion details from the input without submitting a search', async () => {
    const surface = await openSearchSurface(name, { local: {
      [quickAnswerUnits.key]: true, [quickAnswerElement.key]: true, [quickAnswerSize.key]: 'large'
    } });
    const details = () => surface.root().querySelector('.x-lumno-quick-answer__panel');
    const trigger = () => surface.root().querySelector('button[data-quick-answer-details]');
    await surface.type('5 km');
    const summary = trigger();
    expect(summary).not.toBeNull();
    expect(summary?.parentElement?.dataset.size).toBe('large');
    surface.press('Tab');
    expect(surface.root().activeElement).toBe(summary);
    surface.press('Enter');
    expect(surface.navigation()).toBeNull();
    if (!summary) throw new Error('Quick answer summary did not load');
    if (summary.getAttribute('aria-expanded') === 'false') surface.click(summary);
    expect(summary.getAttribute('aria-expanded')).toBe('true');
    expect(details()?.querySelector('dd')?.textContent).toBe('3.10686 mi');
    const results = surface.root().querySelector(name === 'overlay' ? '.x-ov-suggestions-container' : '#_x_extension_newtab_suggestions_container_2024_unique_');
    const panel = details();
    if (!panel || !results) throw new Error('Expected details and the search results');
    expect(surface.input().parentElement?.contains(panel)).toBe(false);
    expect(panel.compareDocumentPosition(results) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await surface.type('element Fe');
    expect(details()).toBeNull();
    expect(trigger()?.querySelector('output')?.textContent).toBe('#26 · Fe · Iron');
    const element = trigger();
    if (!element) throw new Error('Element preview did not load');
    surface.click(element);
    expect(details()?.querySelector('thead')?.textContent).toContain('Molar mass (g/mol)');
    expect(Array.from(details()?.querySelectorAll('tbody td') ?? [], (cell) => cell.textContent)).toEqual(['26', '55.845', 'Solid']);
  });

  it('shows only the exact element and uses the selected mass unit', async () => {
    const surface = await openSearchSurface(name, { local: {
      [quickAnswerElement.key]: true, [quickAnswerElementMassUnit.key]: 'u', [quickAnswerAutoDetails.key]: true
    } });
    await surface.type('element 1');
    expect(surface.root().querySelector('output[data-quick-answer="element"]')?.textContent).toBe('#1 · H · Hydrogen');
    const table = surface.root().querySelector('.x-lumno-quick-answer__elements');
    expect(table?.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(table?.querySelector('thead')?.textContent).toContain('Atomic mass (u)');
    expect(Array.from(table?.querySelectorAll('tbody td') ?? [], (cell) => cell.textContent)).toEqual(['1', '1.0080', 'Gas']);
  });

  it('automatically opens the color swatch and honors the chosen inline format', async () => {
    const surface = await openSearchSurface(name, { local: {
      [quickAnswerColor.key]: true, [quickAnswerColorPreview.key]: 'rgb', [quickAnswerAutoDetails.key]: true,
      [quickAnswerSize.key]: 'standard'
    } });
    await surface.type('hsl(120 100% 50%)');
    expect(surface.root().querySelector('output[data-quick-answer="color"]')?.textContent).toBe('rgb(0, 255, 0)');
    const panel = surface.root().querySelector('.x-lumno-quick-answer__panel');
    expect(panel?.getAttribute('data-size')).toBe('small');
    expect(panel?.querySelector('.x-lumno-quick-answer__sample span')).not.toBeNull();
    expect(Array.from(panel?.querySelectorAll('dt') ?? [], (element) => element.textContent)).toEqual(['HEX', 'RGB', 'HSL', 'HWB']);
  });

  it('shows the default conversion inline and opens its table only on request', async () => {
    const surface = await openSearchSurface(name, { local: {
      [quickAnswerUnits.key]: true, [quickAnswerUnitPreference.key]: 'metric', [quickAnswerAutoDetails.key]: true
    } });
    const details = () => surface.root().querySelector('.x-lumno-quick-answer__panel[data-kind="units"]');

    await surface.type('5 km to mi');
    expect(details()?.querySelector('dd')?.textContent).toBe('3.10686 mi');
    await surface.type('5 km');
    expect(surface.root().querySelector('output[data-quick-answer="units"]')?.textContent).toBe('= 5000 m');
    expect(details()).toBeNull();

    const trigger = surface.root().querySelector('button[data-quick-answer-details]');
    if (!trigger) throw new Error('Expected the conversion details trigger');
    surface.click(trigger);
    expect(details()?.querySelector('dd')?.textContent).toBe('5000 m');
  });

  it('hides enabled previews while fork features are paused', async () => {
    const surface = await openSearchSurface(name, { local: {
      [forkFeaturesEnabled.key]: false, [quickAnswerColor.key]: true
    } });
    const answer = () => surface.root().querySelector('output[data-quick-answer]');
    await surface.type('#abc');
    expect(answer()).toBeNull();
  });
});

it('repositions floating New Tab results when the docked details change height', async () => {
  const resizeCallbacks = new Map<Element, () => void>();
  vi.stubGlobal('ResizeObserver', class {
    private readonly notify: () => void;
    constructor(notify: () => void) { this.notify = notify; }
    observe(element: Element) { resizeCallbacks.set(element, this.notify); }
    unobserve(element: Element) { resizeCallbacks.delete(element); }
    disconnect() {}
  });
  const surface = await openSearchSurface('newtab', {
    local: { [quickAnswerUnits.key]: true },
    respond: (message) => message.action === 'getSearchSuggestions'
      ? { suggestions: [{ type: 'bookmark', title: 'Unit converter', url: 'https://example.test/' }] }
      : undefined
  });
  const searchLayer = document.getElementById('_x_extension_newtab_search_layer_2024_unique_');
  const results = document.getElementById('_x_extension_newtab_suggestions_container_2024_unique_');
  if (!searchLayer || !results) throw new Error('Expected the New Tab search surfaces');
  vi.spyOn(searchLayer, 'getBoundingClientRect').mockImplementation(() => new DOMRect(
    20, 100, 640, searchLayer.querySelector('.x-lumno-quick-answer__panel') ? 200 : 44
  ));
  const notifyResize = resizeCallbacks.get(searchLayer);
  if (!notifyResize) throw new Error('The New Tab layout did not observe the search layer');

  await surface.type('5 km');
  await surface.waitFor(() => results.dataset.visible === 'true', 'Expected visible search results');
  notifyResize();
  expect(results.style.top).toBe('143px');

  const trigger = surface.root().querySelector('button[data-quick-answer-details]');
  if (!trigger) throw new Error('Expected the quick answer trigger');
  surface.click(trigger);
  notifyResize();
  expect(results.style.top).toBe('299px');

  surface.click(trigger);
  notifyResize();
  expect(results.style.top).toBe('143px');
});
