import { useState } from 'react';
import { normalizeItems, parseDomainBlocklist } from '../../../domain/blacklist-utils';
import { forkFeaturesEnabled, searchBlacklist } from '../../../domain/settings';
import { useSetting } from '../../../shared/react/use-setting';
import { useMessages, useOptionsPage } from '../../app/context';
import { SettingBadge } from '../../react/setting-rows';

export function DomainBlocklistImport() {
  const { settingsStore, notifyNewtab, showToast } = useOptionsPage();
  const t = useMessages();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const enabled = useSetting(settingsStore, forkFeaturesEnabled);
  const label = t('blacklist_import_domains', 'Import domains');

  async function save(): Promise<void> {
    if (!settingsStore.get(forkFeaturesEnabled)) return;
    const result = parseDomainBlocklist(value);
    if ('invalidLine' in result) {
      setError(t('blacklist_import_invalid_line', 'Line {line} needs a domain name.').replace('{line}', String(result.invalidLine)));
      return;
    }
    if (!result.rules.length) return;
    setBusy(true);
    try {
      await settingsStore.include([searchBlacklist]);
      if (!settingsStore.get(forkFeaturesEnabled)) return;
      const current = normalizeItems(settingsStore.get(searchBlacklist));
      const combined = normalizeItems([...current, ...result.rules]);
      // Chrome's per-item sync quota includes the key and JSON-encoded value.
      if (new TextEncoder().encode(searchBlacklist.key + JSON.stringify(combined)).length > 8192) {
        setError(t('blacklist_import_too_large', 'These domains exceed the storage limit for the global blocklist.'));
        return;
      }
      await settingsStore.set(searchBlacklist, combined);
      notifyNewtab('recent');
      setValue('');
      showToast(t('toast_saved', 'Saved'), false);
    } catch (_error) {
      setError(t('toast_error', 'Could not save changes.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="lumno-domain-blocklist-import" id="lumno-domain-import">
      <summary>{label} <SettingBadge label={t('settings_fork_badge', 'Fork')} /></summary>
      <div className="_x_extension_shortcut_field_2024_unique_">
        <p className="_x_extension_setting_desc_2024_unique_">{t('blacklist_import_domains_help', 'Paste one domain per line. Each rule hides that domain and its subdomains from Lumno results.')}</p>
        <textarea
          aria-label={label}
          className="_x_extension_shortcut_input_2024_unique_"
          disabled={!enabled || busy}
          maxLength={32768}
          onChange={(event) => { setValue(event.currentTarget.value); setError(''); }}
          rows={5}
          spellCheck={false}
          value={value}
        />
        {error && <div className="_x_extension_shortcut_error_2024_unique_" role="alert">{error}</div>}
        <button className="_x_extension_shortcut_submit_2024_unique_" disabled={!enabled || busy || !value.trim()} onClick={() => void save()} type="button">{label}</button>
      </div>
    </details>
  );
}
