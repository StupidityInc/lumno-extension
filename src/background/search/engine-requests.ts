// Suggestions from the default search engine: fetching them with a timeout,
// and the requests a prefetch starts and the query that follows consumes.
import type { MessageSender } from '../message-router';
import { classifyQuickAnswer } from '../../domain/search/quick-answers';
import { getQuickAnswerOptions, QUICK_ANSWER_SETTINGS } from '../../domain/settings/fork';
import { getCustomSuggestionSource, getSuggestionSource } from '../../domain/search/suggestion-parsers';
import type { SuggestionResponseKind } from '../../domain/search/suggestion-parsers';
import type { EngineSuggestionRequest } from './types';
import { defaultSearchEngineStateReady, getDefaultSearchEngineId } from './default-engine';
import * as SearchDirectNavigation from '../../domain/search/utils/direct-navigation';
import { normalizeEntries } from '../../domain/search/search-input-history';
import { forkFeaturesEnabled, newtabPresentationMode, searchAutocompleteProvider, searchInputHistory, siteSearchAvailability, siteSearchAutocompleteEnabled, siteSearchCustom, siteSearchDisabled } from '../../domain/settings';
import { workerSettings } from '../worker-context';
import { loadSiteSearchProviders } from './site-search-providers';

function getSearchEngineSuggestionRequestKey(request: { context?: unknown } | null | undefined, sender: MessageSender | null | undefined): string {
  const senderTabId = sender && sender.tab && typeof sender.tab.id === 'number'
    ? sender.tab.id
    : 'extension';
  const senderFrameId = sender && typeof sender.frameId === 'number' ? sender.frameId : 0;
  const context = request && request.context ? String(request.context) : 'unknown';
  return `${senderTabId}:${senderFrameId}:${context}`;
}

const SEARCH_ENGINE_SUGGEST_TIMEOUT_MS = 900;

const SEARCH_ENGINE_SUGGEST_PREFETCH_DELAY_MS = 120;

const SEARCH_ENGINE_SUGGEST_PREFETCH_RETENTION_MS = 1500;

const searchEngineSuggestionRequests = new Map<string, EngineSuggestionRequest>();

// What a suggestion service answered, as JSON or as text; null or '' when
// it did not answer.
async function fetchSuggestionResponse(url: string, kind: SuggestionResponseKind, signal?: AbortSignal, custom = false): Promise<unknown> {
  const response = await fetch(url, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    cache: 'no-store',
    ...(signal ? { signal } : {})
  });
  if (!response || !response.ok) {
    return kind === 'json' ? null : '';
  }
  return custom ? readBoundedJson(response) : kind === 'json' ? response.json() : response.text();
}

async function readBoundedJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) {
    return null;
  }
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        return JSON.parse(text + decoder.decode());
      }
      size += value.byteLength;
      if (size > 64 * 1024) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

function canSuggest(query: string): boolean {
  // Commands and URL-like inputs, including prefilled page addresses, stay local.
  return Boolean(query) && query.length <= 512 && !query.startsWith('/') &&
    !SearchDirectNavigation.isUrlLikeSearchQuery(query);
}

async function fetchSearchSuggestionsForEngine(query: string, signal: AbortSignal, siteKey?: string): Promise<unknown[]> {
  if (!canSuggest(query)) {
    return [];
  }
  await workerSettings.ready;
  if (signal.aborted || !workerSettings.get(forkFeaturesEnabled) ||
      (siteKey !== undefined && !workerSettings.get(siteSearchAutocompleteEnabled))) {
    return [];
  }
  if (siteKey === undefined && classifyQuickAnswer(query, getQuickAnswerOptions(workerSettings))) return [];
  const selected = workerSettings.get(searchAutocompleteProvider);
  if (siteKey === undefined && selected === 'local') {
    if (workerSettings.get(newtabPresentationMode)) {
      return [];
    }
    const prefix = query.toLowerCase();
    return normalizeEntries(workerSettings.get(searchInputHistory)).reverse().filter((entry) => (
      entry.toLowerCase().startsWith(prefix) && canSuggest(entry)
    ));
  }
  const site = siteKey === undefined ? undefined : (await loadSiteSearchProviders())
    .find((item) => item.key === siteKey && !item.disabled && !item.action);
  const source = siteKey === undefined
    ? getSuggestionSource(selected === 'engine' ? getDefaultSearchEngineId() : selected)
    : site && getCustomSuggestionSource(site.suggestionTemplate, site.template || '');
  if (!source || signal.aborted) {
    return [];
  }
  const custom = siteKey !== undefined;
  const reply = await fetchSuggestionResponse(source.url(query), source.kind, signal, custom);
  return source.read(reply).filter((item) => typeof item === 'string' && item.length <= 512);
}

async function fetchSearchEngineSuggestionsWithTimeout(query: string, externalSignal: AbortSignal | null | undefined, siteKey?: string): Promise<unknown[]> {
  if (externalSignal && externalSignal.aborted) {
    return [];
  }
  const requestController = new AbortController();
  const forwardExternalAbort = () => requestController.abort();
  if (externalSignal) {
    externalSignal.addEventListener('abort', forwardExternalAbort, { once: true });
  }
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  try {
    const timeoutPromise = new Promise<unknown[]>((resolve) => {
      timeoutId = setTimeout(() => {
        requestController.abort();
        resolve([]);
      }, SEARCH_ENGINE_SUGGEST_TIMEOUT_MS);
    });
    return await Promise.race([
      fetchSearchSuggestionsForEngine(query, requestController.signal, siteKey).catch(() => []),
      timeoutPromise
    ]);
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    if (externalSignal) {
      externalSignal.removeEventListener('abort', forwardExternalAbort);
    }
  }
}

function shouldPrefetchSearchEngineSuggestions(
  request: { context?: unknown; sourceTypes?: unknown } | null | undefined,
  query: unknown
): boolean {
  const context = request && request.context ? String(request.context) : '';
  const normalizedQuery = String(query || '').trim();
  const sourceTypes = request ? request.sourceTypes : undefined;
  const isScopedLocalSearch = Array.isArray(sourceTypes) && sourceTypes.length > 0;
  return (context === 'newtab' || context === 'overlay') &&
    canSuggest(normalizedQuery) &&
    !isScopedLocalSearch;
}

function clearSearchEngineSuggestionRequestTimers(record: EngineSuggestionRequest | null | undefined): void {
  if (!record) {
    return;
  }
  if (record.startTimer !== null) {
    clearTimeout(record.startTimer);
    record.startTimer = null;
  }
  if (record.releaseTimer !== null) {
    clearTimeout(record.releaseTimer);
    record.releaseTimer = null;
  }
}

function releaseSearchEngineSuggestionRequest(requestKey: string, record: EngineSuggestionRequest | null | undefined): void {
  if (!record || searchEngineSuggestionRequests.get(requestKey) !== record) {
    return;
  }
  clearSearchEngineSuggestionRequestTimers(record);
  searchEngineSuggestionRequests.delete(requestKey);
}

function abortSearchEngineSuggestionRequest(requestKey: string): void {
  const record = searchEngineSuggestionRequests.get(requestKey);
  if (!record) {
    return;
  }
  clearSearchEngineSuggestionRequestTimers(record);
  if (record.controller && !record.controller.signal.aborted) {
    record.controller.abort();
  }
  if (searchEngineSuggestionRequests.get(requestKey) === record) {
    searchEngineSuggestionRequests.delete(requestKey);
  }
}

function startSearchEngineSuggestionRequest(record: EngineSuggestionRequest | null | undefined): Promise<unknown[]> {
  if (!record) {
    return Promise.resolve([]);
  }
  if (record.promise) {
    return record.promise;
  }
  if (record.startTimer !== null) {
    clearTimeout(record.startTimer);
    record.startTimer = null;
  }
  const promise = Promise.resolve(defaultSearchEngineStateReady)
    .then((): unknown[] | Promise<unknown[]> => {
      if (record.controller.signal.aborted) {
        return [];
      }
      return fetchSearchEngineSuggestionsWithTimeout(record.query, record.controller.signal, record.siteKey);
    })
    .catch((): unknown[] => []);
  record.promise = promise;
  void promise.then(() => {
    if (record.consumed ||
        searchEngineSuggestionRequests.get(record.requestKey) !== record ||
        record.releaseTimer !== null) {
      return;
    }
    record.releaseTimer = setTimeout(() => {
      releaseSearchEngineSuggestionRequest(record.requestKey, record);
    }, SEARCH_ENGINE_SUGGEST_PREFETCH_RETENTION_MS);
  });
  return promise;
}

function getOrCreateSearchEngineSuggestionRequest(
  requestKey: string,
  query: unknown,
  options?: { consume?: boolean; startImmediately?: boolean; delayMs?: number; siteKey?: string } | null
): EngineSuggestionRequest | null {
  const normalizedQuery = String(query || '').trim();
  if (!normalizedQuery) {
    abortSearchEngineSuggestionRequest(requestKey);
    return null;
  }
  const settings = options && typeof options === 'object' ? options : {};
  const existing = searchEngineSuggestionRequests.get(requestKey);
  if (existing && existing.query === normalizedQuery && existing.siteKey === settings.siteKey && !existing.controller.signal.aborted) {
    if (settings.consume === true) {
      existing.consumed = true;
      if (existing.releaseTimer !== null) {
        clearTimeout(existing.releaseTimer);
        existing.releaseTimer = null;
      }
    }
    if (settings.startImmediately === true) {
      void startSearchEngineSuggestionRequest(existing);
    }
    return existing;
  }
  if (existing) {
    abortSearchEngineSuggestionRequest(requestKey);
  }
  const record: EngineSuggestionRequest = {
    requestKey,
    query: normalizedQuery,
    siteKey: settings.siteKey,
    controller: new AbortController(),
    startTimer: null,
    releaseTimer: null,
    promise: null,
    consumed: settings.consume === true
  };
  searchEngineSuggestionRequests.set(requestKey, record);
  const delayMs = Math.max(0, Number(settings.delayMs) || 0);
  if (delayMs > 0 && settings.startImmediately !== true) {
    record.startTimer = setTimeout(() => {
      record.startTimer = null;
      void startSearchEngineSuggestionRequest(record);
    }, delayMs);
  } else {
    void startSearchEngineSuggestionRequest(record);
  }
  return record;
}

function scheduleSearchEngineSuggestionPrefetch(requestKey: string, query: unknown): EngineSuggestionRequest | null {
  return getOrCreateSearchEngineSuggestionRequest(requestKey, query, {
    delayMs: SEARCH_ENGINE_SUGGEST_PREFETCH_DELAY_MS
  });
}

function consumeSearchEngineSuggestionRequest(requestKey: string, query: unknown, siteKey?: string): EngineSuggestionRequest | null {
  return getOrCreateSearchEngineSuggestionRequest(requestKey, query, {
    consume: true,
    startImmediately: true,
    siteKey
  });
}

workerSettings.subscribe([forkFeaturesEnabled, ...QUICK_ANSWER_SETTINGS, searchAutocompleteProvider, newtabPresentationMode, siteSearchAvailability, siteSearchAutocompleteEnabled, siteSearchCustom, siteSearchDisabled], () => {
  searchEngineSuggestionRequests.forEach((_request, key) => abortSearchEngineSuggestionRequest(key));
});

export {
  abortSearchEngineSuggestionRequest,
  consumeSearchEngineSuggestionRequest,
  fetchSearchEngineSuggestionsWithTimeout,
  getSearchEngineSuggestionRequestKey,
  releaseSearchEngineSuggestionRequest,
  scheduleSearchEngineSuggestionPrefetch,
  searchEngineSuggestionRequests,
  shouldPrefetchSearchEngineSuggestions,
  startSearchEngineSuggestionRequest
};
