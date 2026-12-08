import { useEffect, useState } from 'react';
import {
  OPTIONAL_BROWSER_PERMISSIONS,
  followBrowserPermissions,
  hasBrowserPermission,
  type OptionalBrowserPermission
} from '../../../platform/browser-data-access';
import { useMessages, useOptionsPage } from '../../app/context';
import { SettingBadge } from '../../react/setting-rows';

const NO_PERMISSIONS: ReadonlySet<OptionalBrowserPermission> = new Set();

function useGrantedPermissions() {
  const [granted, setGranted] = useState<ReadonlySet<OptionalBrowserPermission> | null>(() => {
    if (typeof chrome === 'undefined') return NO_PERMISSIONS;
    if (typeof chrome.permissions?.contains === 'function') return null;
    return new Set(OPTIONAL_BROWSER_PERMISSIONS.filter((name) => Boolean(chrome[name])));
  });
  useEffect(() => {
    let version = 0;
    const refresh = () => {
      const request = ++version;
      void Promise.all(OPTIONAL_BROWSER_PERMISSIONS.map(hasBrowserPermission)).then((allowed) => {
        if (request === version) setGranted(new Set(OPTIONAL_BROWSER_PERMISSIONS.filter((_name, index) => allowed[index])));
      });
    };
    const stop = followBrowserPermissions(OPTIONAL_BROWSER_PERMISSIONS, refresh);
    refresh();
    return () => { version += 1; stop(); };
  }, []);
  return granted;
}

export function useBrowserPermissions() {
  return useGrantedPermissions() ?? NO_PERMISSIONS;
}

export function BrowserDataPermissions() {
  const t = useMessages();
  const { showToast } = useOptionsPage();
  const granted = useGrantedPermissions();
  const [pending, setPending] = useState<OptionalBrowserPermission | null>(null);
  const api = typeof chrome !== 'undefined' ? chrome.permissions : undefined;
  const details: Record<OptionalBrowserPermission, { title: string; impact: string }> = {
    history: {
      title: t('search_tag_history', 'History'),
      impact: t('settings_permission_history_impact', 'Revoking removes history results and Recently visited cards, and limits the visit information available to progress tracking.')
    },
    bookmarks: {
      title: t('bookmarks_heading', 'Bookmarks'),
      impact: t('settings_permission_bookmarks_impact', 'Revoking hides bookmark results and the New Tab bookmark grid, including its folder actions.')
    },
    topSites: {
      title: t('search_tag_top_site', 'Top sites'),
      impact: t('settings_permission_top_sites_impact', 'Revoking removes the browser’s Top Sites list from search results and New Tab site cards. The cards can still use history where available.')
    },
    contextMenus: {
      title: t('settings_permission_context_menus', 'Right-click menu'),
      impact: t('settings_permission_context_menus_impact', 'Revoking disables the page right-click action for adding Lumno shortcuts. The Lumno toolbar button can still add shortcuts.')
    },
    webRequest: {
      title: t('settings_permission_web_request', 'Link preview redirects'),
      impact: t('settings_permission_web_request_impact', 'Revoking stops the browser from reporting preview frame redirects to Lumno. Some previews that redirect to another site may fail to load.')
    }
  };

  async function change(name: OptionalBrowserPermission, enabled: boolean): Promise<void> {
    if (!api || pending) return;
    setPending(name);
    try {
      if (enabled) {
        await api.request({ permissions: [name] });
      } else if (!await api.remove({ permissions: [name] })) {
        throw new Error('permission-removal-failed');
      }
    } catch (_error) {
      showToast(t('toast_error', 'Could not save changes.'), true);
    } finally {
      setPending(null);
    }
  }

  return (
    <section aria-labelledby="lumno-browser-data-title">
      <p className="_x_extension_setting_title_2024_unique_" id="lumno-browser-data-title">
        {t('settings_privacy_browser_access', 'Browser permissions')} <SettingBadge label={t('settings_fork_badge', 'Fork')} />
      </p>
      <p className="_x_extension_setting_desc_2024_unique_">
        {t('settings_privacy_browser_access_help', 'Choose which permissions Lumno can use. Turning one on may open a browser prompt.')}
      </p>
      {OPTIONAL_BROWSER_PERMISSIONS.map((name) => {
        const id = `lumno-permission-${name}`;
        const { title, impact } = details[name];
        return (
          <div className="_x_extension_setting_row_2024_unique_ _x_extension_setting_row_compact_2024_unique_" key={name}>
            <div>
              <label className="_x_extension_setting_title_2024_unique_" htmlFor={id}>{title}</label>
              <p className="_x_extension_setting_desc_2024_unique_" id={`${id}-impact`}>{impact}</p>
            </div>
            <label className="_x_extension_switch_2024_unique_" htmlFor={id}>
              <input
                aria-busy={pending === name ? true : undefined}
                aria-describedby={`${id}-impact`}
                checked={granted?.has(name) ?? false}
                disabled={!granted || !api || pending !== null}
                id={id}
                onChange={(event) => void change(name, event.currentTarget.checked)}
                role="switch"
                type="checkbox"
              />
              <span aria-hidden="true" className="_x_extension_switch_slider_2024_unique_" />
            </label>
          </div>
        );
      })}
    </section>
  );
}
