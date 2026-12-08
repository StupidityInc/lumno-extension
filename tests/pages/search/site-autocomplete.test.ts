import { describe, expect, it } from 'vitest';
import { siteSearchCustom } from '../../../src/domain/settings/search';
import { SURFACES, openSearchSurface, suggestionOf } from './surfaces';

const provider = {
  id: 'example-docs',
  _xIsCustom: true,
  key: 'docs',
  name: 'Example Docs',
  template: 'https://example.com/search?q={query}',
  suggestionTemplate: 'https://example.com/suggest?q={query}'
};

describe.each(SURFACES)('%s site autocomplete', (name) => {
  it('requests the configured scope only and opens the selected completion on that site', async () => {
    const surface = await openSearchSurface(name, {
      settings: { [siteSearchCustom.key]: [provider] },
      openContext: { siteSearchProviders: [provider] },
      respond(message) {
        if (message.action === 'getSearchEngineSuggestions' && message.siteKey === provider.key) {
          return { completions: ['hello world'] };
        }
        return undefined;
      }
    });
    await surface.type('docs');
    surface.press('Tab');
    await surface.settle(80);
    expect(surface.scopeLabel()).toBe('Example Docs');

    await surface.type('hello');
    const completion = () => surface.suggestions().find((row) => suggestionOf(row).searchQuery === 'hello world');
    await surface.waitFor(completion, 'The site completion did not appear');
    const requests = surface.messages.filter((message) => message.query === 'hello' &&
      (message.action === 'getSearchSuggestions' || message.action === 'getSearchEngineSuggestions'));
    expect(requests).toMatchObject([{ action: 'getSearchEngineSuggestions', siteKey: 'docs' }]);

    const row = completion();
    if (!row) throw new Error('The site completion disappeared');
    surface.click(row);
    await surface.settle(80);
    expect(surface.navigation()).toEqual({ url: 'https://example.com/search?q=hello%20world' });
  });
});
