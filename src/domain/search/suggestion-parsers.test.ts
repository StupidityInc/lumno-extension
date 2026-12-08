import { describe, expect, it } from 'vitest';
import { extractJsonArray, getCustomSuggestionSource, getSuggestionSource, parseJsonpPayload } from './suggestion-parsers';

describe('custom autocomplete endpoints', () => {
  const site = 'https://example.com/search?q={query}';

  it('encodes search text as one parameter and reads JSON suggestions', () => {
    const source = getCustomSuggestionSource('https://example.com/suggest?limit=5&q={query}', site);
    if (!source) throw new Error('The same-origin endpoint was rejected');
    const url = new URL(source.url('one &q=two # three'));
    expect([...url.searchParams]).toEqual([['limit', '5'], ['q', 'one &q=two # three']]);
    expect(source.read(['one two'])).toEqual(['one two']);
    expect(source.read(['one', ['one two']])).toEqual(['one two']);
  });

  it.each([
    'http://example.com/suggest?q={query}',
    'https://other.example.com/suggest?q={query}',
    'https://user@example.com/suggest?q={query}',
    'https://example.com/{query}',
    'https://example.com/suggest?q={query}&q=fixed',
    'https://example.com/suggest?q={query}#fragment',
    'https://example.com/suggest?q=prefix-{query}',
    'https://example.com/suggest?{query}=value'
  ])('rejects %s', (endpoint) => {
    expect(getCustomSuggestionSource(endpoint, site)).toBeNull();
  });
});

describe('search engine suggestion parsers', () => {
  it('reads the OpenSearch answer of Google, Bing and Yandex', () => {
    ['google', 'bing', 'yandex'].forEach((engine) => {
      expect(getSuggestionSource(engine)?.read(['lum', ['lumno', 'lumen']])).toEqual(['lumno', 'lumen']);
    });
  });

  it('reads the fields Baidu, DuckDuckGo and Shenma answer with', () => {
    expect(getSuggestionSource('baidu')?.read({ g: [{ q: 'a' }, { q: 'b' }, {}] })).toEqual(['a', 'b']);
    expect(getSuggestionSource('duckduckgo')?.read([{ phrase: 'x' }])).toEqual(['x']);
    expect(getSuggestionSource('shenma')?.read({ r: [{ w: 'y' }] })).toEqual(['y']);
  });

  it('reads Sogou and Yahoo from text', () => {
    expect(getSuggestionSource('sogou')?.read('window.sug = ["q", ["s1", "s2"]];')).toEqual(['s1', 's2']);
    expect(getSuggestionSource('yahoo')?.read('cb({"gossip":{"results":[{"key":"k1"}]}})')).toEqual(['k1']);
    expect(getSuggestionSource('yahoo')?.read('[["first", "second"]]')).toEqual(['first', 'second']);
  });

  it('reads another shape as no suggestions, and knows no source for other engines', () => {
    expect(getSuggestionSource('google')?.read({ not: 'a list' })).toEqual([]);
    expect(getSuggestionSource('baidu')?.read(null)).toEqual([]);
    expect(getSuggestionSource('unknown')).toBeNull();
    expect(getSuggestionSource('toString')).toBeNull();
    expect(parseJsonpPayload('no callback')).toBeNull();
    expect(extractJsonArray('[broken')).toBeNull();
  });
});
