import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { getTag } from '../../../../tests/fakes/dom';
import { cleanUpOptionsViews, renderOptionsView } from '../../../../tests/fakes/options-page';
import { BrowserDataPermissions, useBrowserPermissions } from './browser-data-permissions';
import { GeneralSearchSection } from './search-section';

afterEach(cleanUpOptionsViews);

it('reflects browser-confirmed grants and revocations in the permission switch', async () => {
  let granted = false;
  const listeners = new Set<(change: { permissions: string[] }) => void>();
  const event = {
    addListener: (fn: (change: { permissions: string[] }) => void) => listeners.add(fn),
    removeListener: (fn: (change: { permissions: string[] }) => void) => listeners.delete(fn)
  };
  function change(allowed: boolean) {
    granted = allowed;
    listeners.forEach((fn) => fn({ permissions: ['history'] }));
    return Promise.resolve(true);
  }
  const request = vi.fn(() => change(true));
  const remove = vi.fn(() => change(false));
  const permissions = {
    contains: async ({ permissions: names }: { permissions: string[] }) => names.includes('history') && granted,
    request, remove, onAdded: event, onRemoved: event
  };
  function Fixture() {
    Reflect.set(chrome, 'permissions', permissions);
    const access = useBrowserPermissions();
    return <><output>{access.has('history') ? 'granted' : 'revoked'}</output><BrowserDataPermissions /><GeneralSearchSection /></>;
  }
  const { host, settings } = renderOptionsView(<Fixture />);
  const control = () => getTag(host, '#lumno-permission-history[role="switch"]', 'input');
  const historyResult = () => getTag(host, '[data-search-result-source-type="history"]', 'input');
  await settings.settle();
  expect(control().checked).toBe(false);
  expect(control().labels?.[0]?.textContent).toBe('History');
  expect(control().getAttribute('aria-describedby')).toBe('lumno-permission-history-impact');
  expect(historyResult().disabled).toBe(true);
  expect(historyResult().parentElement?.dataset.permissionBlocked).toBe('true');
  expect(getTag(host, '#lumno-permission-webRequest-impact', 'p').textContent).toContain('preview frame redirects');

  let dismissPrompt = () => {};
  request.mockImplementationOnce(() => new Promise((resolve) => { dismissPrompt = () => resolve(false); }));
  await act(async () => { control().click(); });
  expect(control().disabled).toBe(true);
  expect(control().checked).toBe(false);
  await act(async () => { dismissPrompt(); });
  expect(control().disabled).toBe(false);
  expect(control().checked).toBe(false);
  expect(historyResult().disabled).toBe(true);

  await act(async () => { control().click(); });
  expect(request).toHaveBeenCalledWith({ permissions: ['history'] });
  expect(control().checked).toBe(true);
  expect(historyResult().disabled).toBe(false);

  await act(async () => { control().click(); });
  expect(remove).toHaveBeenCalledWith({ permissions: ['history'] });
  expect(control().checked).toBe(false);
  expect(host.querySelector('output')?.textContent).toBe('revoked');
  expect(historyResult().disabled).toBe(true);
});
