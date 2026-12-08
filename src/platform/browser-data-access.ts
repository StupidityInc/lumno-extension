import type { SearchSourceType } from '../domain/search/types';

const BROWSER_DATA_PERMISSIONS = ['history', 'topSites', 'bookmarks'] as const;
type BrowserDataPermission = typeof BROWSER_DATA_PERMISSIONS[number];
const OPTIONAL_BROWSER_PERMISSIONS = [...BROWSER_DATA_PERMISSIONS, 'contextMenus', 'webRequest'] as const;
type OptionalBrowserPermission = typeof OPTIONAL_BROWSER_PERMISSIONS[number];

const SEARCH_SOURCE_PERMISSION: Record<SearchSourceType, BrowserDataPermission> = {
  history: 'history',
  topSite: 'topSites',
  bookmark: 'bookmarks'
};

function hasBrowserDataApi(permission: BrowserDataPermission): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome[permission]);
}

async function hasBrowserPermission(permission: OptionalBrowserPermission): Promise<boolean> {
  const api = typeof chrome !== 'undefined' ? chrome.permissions : undefined;
  if (typeof api?.contains !== 'function') return typeof chrome !== 'undefined' && Boolean(chrome[permission]);
  try {
    return await api.contains({ permissions: [permission] });
  } catch (_error) {
    return false;
  }
}

function followBrowserPermissions<T extends OptionalBrowserPermission>(
  names: readonly T[],
  onChange: (changed: T[], granted: boolean) => void,
  api = typeof chrome !== 'undefined' ? chrome.permissions : undefined
): () => void {
  const listener = ({ permissions }: chrome.permissions.Permissions) => {
    return names.filter((name) => permissions?.includes(name));
  };
  const added = (change: chrome.permissions.Permissions) => {
    const names = listener(change);
    if (names.length) onChange(names, true);
  };
  const removed = (change: chrome.permissions.Permissions) => {
    const names = listener(change);
    if (names.length) onChange(names, false);
  };
  api?.onAdded?.addListener(added);
  api?.onRemoved?.addListener(removed);
  return () => {
    api?.onAdded?.removeListener(added);
    api?.onRemoved?.removeListener(removed);
  };
}

function followBrowserDataPermissions(onChange: (changed: BrowserDataPermission[]) => void): () => void {
  return followBrowserPermissions(BROWSER_DATA_PERMISSIONS, onChange);
}

export { OPTIONAL_BROWSER_PERMISSIONS, SEARCH_SOURCE_PERMISSION, followBrowserDataPermissions, followBrowserPermissions, hasBrowserDataApi, hasBrowserPermission };
export type { BrowserDataPermission, OptionalBrowserPermission };
