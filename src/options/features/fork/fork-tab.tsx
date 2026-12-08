import { useState } from 'react';
import { forkFeaturesEnabled } from '../../../domain/settings/fork';
import { callStorage } from '../../../platform/storage-call';
import { useSetting } from '../../../shared/react/use-setting';
import { useMessages, useOptionsPage } from '../../app/context';
import { SettingDivider, SettingToggleRow } from '../../react/setting-rows';
import type { SettingsTabKey } from '../navigation/tabs';

export function ForkTab({ openSetting }: { openSetting(tab: SettingsTabKey, target: string): void }) {
  const { settingsStore, showToast } = useOptionsPage();
  const t = useMessages();
  const enabled = useSetting(settingsStore, forkFeaturesEnabled);
  const [saving, setSaving] = useState(false);
  const [failedWrites, setFailedWrites] = useState(0);
  const title = t('settings_fork_enabled', 'Enable fork features');
  const features = [
    { tab: 'general', target: 'search-autocomplete', title: t('settings_search_autocomplete_provider', 'General search suggestions'),
      detail: t('settings_fork_autocomplete_detail', 'Choose local search history or a web provider. Web providers receive partial queries as you type.') },
    { tab: 'general', target: 'quick-answers', title: t('settings_quick_answers_title', 'Quick answers'),
      detail: t('settings_quick_answers_help', 'Show answers as you type in Lumno. Quick answers run on this device.') },
    { tab: 'general', target: 'site-autocomplete', title: t('settings_privacy_site_autocomplete', 'Site autocomplete requests'),
      detail: t('settings_fork_site_detail', 'Custom search sources can suggest queries through an HTTPS endpoint when you search within that source.') },
    { tab: 'general', target: 'switch-suggestions', title: t('settings_search_switch_suggestions', 'Switch-to-tab suggestions'),
      detail: t('settings_fork_switch_detail', 'Choose whether search results offer to switch to tabs you already have open.') },
    { tab: 'shortcuts', target: 'search-sources', title: t('settings_tab_shortcuts', 'Search sources'),
      detail: t('settings_fork_sources_detail', 'Choose which engines and websites appear as search scopes. Bundled sources start disabled.') },
    { tab: 'general', target: 'browser-permissions', title: t('settings_privacy_browser_access', 'Browser permissions'),
      detail: t('settings_fork_permissions_detail', 'See what each permission enables. Grant or revoke access even while fork features are paused.') },
    { tab: 'general', target: 'privacy', title: t('settings_privacy_title', 'Privacy'),
      detail: t('settings_fork_privacy_detail', 'Find controls for enhanced icons, link previews, selection actions, and progress tracking in one place.') },
    { tab: 'blacklist', target: 'domain-import', title: t('blacklist_import_domains', 'Import domains'),
      detail: t('blacklist_import_domains_help', 'Paste one domain per line. Each rule hides that domain and its subdomains from Lumno results.') }
  ] as const;

  async function save(checked: boolean): Promise<void> {
    setSaving(true);
    try {
      // Keep Options in step with the worker by following the persisted change.
      await callStorage(chrome, (done) => chrome.storage.local.set({ [forkFeaturesEnabled.key]: checked }, done));
    } catch (_error) {
      setFailedWrites((version) => version + 1);
      showToast(t('toast_error', 'Could not save changes.'), true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <SettingToggleRow
        key={failedWrites}
        model={{
          title,
          description: t('settings_fork_help', 'Turn this off to pause autocomplete and quick answers and lock marked editing controls. Browser permissions stay available, and your saved search sources, result visibility, and blocklist rules still apply.'),
          toggle: { id: forkFeaturesEnabled.key, checked: enabled, disabled: saving, ariaLabel: title }
        }}
        onChange={(checked) => void save(checked)}
      />
      <SettingDivider />
      <dl className="lumno-fork-feature-list">
        {features.map(({ title, detail, tab, target }) => (
          <div key={title}>
            <dt><button className="lumno-fork-setting-link" onClick={() => openSetting(tab, target)} type="button">{title} <span aria-hidden="true">→</span></button></dt>
            <dd className="_x_extension_setting_desc_2024_unique_">{detail}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
