import {
  faviconEnhancedFetchEnabled,
  forkFeaturesEnabled,
  linkPreviewEnabled,
  progressTrackingEnabled,
  selectionQuickActionsEnabled,
  siteSearchAutocompleteEnabled
} from '../../../domain/settings';
import { useSetting } from '../../../shared/react/use-setting';
import { useMessages, useOptionsPage } from '../../app/context';
import { BrowserDataPermissions } from './browser-data-permissions';
import { SettingBadge, SettingDivider, SettingToggleRow } from '../../react/setting-rows';

export function GeneralPrivacySection() {
  const { settingsStore, showToast } = useOptionsPage();
  const t = useMessages();
  const forkEnabled = useSetting(settingsStore, forkFeaturesEnabled);
  const badge = t('settings_fork_badge', 'Fork');
  const siteAutocomplete = useSetting(settingsStore, siteSearchAutocompleteEnabled);
  const enhancedFavicons = useSetting(settingsStore, faviconEnhancedFetchEnabled);
  const linkPreviews = useSetting(settingsStore, linkPreviewEnabled);
  const selectionActions = useSetting(settingsStore, selectionQuickActionsEnabled);
  const progressTracking = useSetting(settingsStore, progressTrackingEnabled);

  const toggles = [
    { setting: siteSearchAutocompleteEnabled, checked: siteAutocomplete, title: t('settings_privacy_site_autocomplete', 'Site autocomplete requests') },
    { setting: faviconEnhancedFetchEnabled, checked: enhancedFavicons, title: t('settings_favicon_enhanced_fetch_title', 'Enhanced favicon fetching') },
    { setting: linkPreviewEnabled, checked: linkPreviews, title: t('settings_link_preview_title', 'Link preview') },
    { setting: selectionQuickActionsEnabled, checked: selectionActions, title: t('settings_selection_quick_actions_title', 'Selection quick actions') },
    { setting: progressTrackingEnabled, checked: progressTracking, title: t('settings_progress_tracking_title', 'Progress tracking') }
  ];
  const onFailure = () => showToast(t('toast_error', 'Could not save changes.'), true);

  return (
    <section aria-labelledby="lumno-privacy-title">
      <p id="lumno-privacy-title" className="_x_extension_section_title_2024_unique_">{t('settings_privacy_title', 'Privacy')} <SettingBadge label={badge} /></p>
      <BrowserDataPermissions />
      <SettingDivider />
      {toggles.map(({ setting, checked, title }) => (
        <SettingToggleRow
          key={setting.key}
          model={{
            id: setting === siteSearchAutocompleteEnabled ? 'lumno-site-autocomplete-row' : undefined,
            title, badge, toggle: { id: `privacy-${setting.key}`, checked, disabled: !forkEnabled, ariaLabel: title }
          }}
          onChange={(next) => void settingsStore.set(setting, next).catch(onFailure)}
        />
      ))}
    </section>
  );
}
