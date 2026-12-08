import providers from '../../assets/data/site-search.json';
import { siteSearchAvailability } from '../../src/domain/settings/search';

// Existing interaction fixtures exercise the sources after opting in.
export const enabledBundledSiteSearchSettings = {
  [siteSearchAvailability.key]: Object.fromEntries(providers.items.map(({ key }) => [`builtin:${key}`, true]))
};
