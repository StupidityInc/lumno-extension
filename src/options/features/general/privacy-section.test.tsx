import { act } from 'react';
import { afterEach, expect, it } from 'vitest';
import { getElement, getTag } from '../../../../tests/fakes/dom';
import { cleanUpOptionsViews, renderOptionsView } from '../../../../tests/fakes/options-page';
import { searchAutocompleteProvider, siteSearchAutocompleteEnabled } from '../../../domain/settings';
import { GeneralPrivacySection } from './privacy-section';

afterEach(cleanUpOptionsViews);

it('shows browser permissions and saves site autocomplete separately from general autocomplete', async () => {
  const { host, settings, writes } = renderOptionsView(<GeneralPrivacySection />, {
    sync: { [searchAutocompleteProvider.key]: 'duckduckgo', [siteSearchAutocompleteEnabled.key]: true }
  });
  await settings.settle();
  const access = getElement(host, '[aria-labelledby="lumno-browser-data-title"]');
  expect(access.textContent).toContain('Revoking hides bookmark results');
  const siteAutocomplete = getTag(host, `#privacy-${siteSearchAutocompleteEnabled.key}`, 'input');
  expect(siteAutocomplete.checked).toBe(true);

  act(() => siteAutocomplete.click());
  await settings.settle();
  expect(writes).toEqual([{ [siteSearchAutocompleteEnabled.key]: false }]);
  expect(settings.data.sync[searchAutocompleteProvider.key]).toBe('duckduckgo');
  expect(siteAutocomplete.checked).toBe(false);
});
