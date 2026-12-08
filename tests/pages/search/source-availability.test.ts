import { describe, expect, it } from 'vitest';
import { overlayOpenTabsDefaultVisible } from '../../../src/domain/settings/overlay-panel';
import { searchSwitchSuggestionsEnabled, siteSearchAvailability } from '../../../src/domain/settings/search';
import { SURFACES, openSearchSurface, suggestionOf } from './surfaces';

describe.each(SURFACES)('%s search source visibility', (name) => {
  it('shows a bundled site only after opting in and leaves its scope when turned off', async () => {
    const surface = await openSearchSurface(name, { settings: { [siteSearchAvailability.key]: {} } });
    await surface.openScopeMenu();
    const youtube = () => surface.root().querySelector('[data-mode-id="provider:yt"]');
    expect(youtube()).toBeNull();

    surface.changeSetting(siteSearchAvailability.key, { 'builtin:yt': true });
    await surface.chooseScope('provider:yt');
    expect(surface.scopeLabel()).toBe('YouTube');

    surface.changeSetting(siteSearchAvailability.key, {});
    await surface.waitFor(() => !surface.scopeLabel(), 'The disabled scope stayed active');
  });

  it('keeps page suggestions when tab switch results are hidden', async () => {
    const surface = await openSearchSurface(name, {
      settings: { [searchSwitchSuggestionsEnabled.key]: false },
      respond(message) {
        if (message.action === 'getSearchSuggestions') {
          return { suggestions: [
            { type: 'openTab', title: 'Example open tab', url: 'https://example.net/', _xMatchedTabId: 10 },
            { type: 'bookmark', title: 'Example bookmark', url: 'https://example.org/' }
          ] };
        }
        return undefined;
      }
    });
    await surface.type('example');
    const types = () => surface.suggestions().map((row) => suggestionOf(row).type);
    await surface.waitFor(() => types().includes('bookmark'), 'The ordinary bookmark did not appear');
    expect(types()).not.toContain('openTab');
  });
});

it('keeps the explicit Open Tabs scope when automatic tab suggestions are off', async () => {
  const surface = await openSearchSurface('overlay', {
    settings: { [searchSwitchSuggestionsEnabled.key]: false, [overlayOpenTabsDefaultVisible.key]: true }
  });
  await surface.settle(100);
  expect(surface.suggestions()).toHaveLength(0);
  surface.press('Tab');
  await surface.settle(900);
  expect(surface.scopeLabel()).toBe('Search open tabs');
});
