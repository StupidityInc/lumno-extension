// The text for a site search or aggregate search key that cannot be saved,
// from the locale message key the checks name.
import type { GetMessage } from '../../options-types';

function getSiteAutocompleteCopy(t: GetMessage) {
  return {
    forkBadge: t('settings_fork_badge', 'Fork'),
    suggestionLabel: t('shortcuts_suggestion_template', 'Autocomplete URL (optional)'),
    suggestionHelp: t('shortcuts_suggestion_template_help', 'This site receives partial queries in its search mode. Use an HTTPS URL on the same origin with {query} as a query parameter value.')
  };
}

function getSiteSearchErrorMessage(getMessage: GetMessage, errorKey: string): string {
  switch (errorKey) {
    case 'shortcuts_error_key':
      return getMessage('shortcuts_error_key', '请填写触发词。');
    case 'shortcuts_error_key_space':
      return getMessage('shortcuts_error_key_space', '触发词不能包含空格。');
    case 'shortcuts_error_key_duplicate':
      return getMessage('shortcuts_error_key_duplicate', '该触发词已存在，请更换。');
    case 'toast_error_template':
      return getMessage('toast_error_template', '搜索模板必须包含 {query}。');
    case 'shortcuts_error_suggestion_template':
      return getMessage('shortcuts_error_suggestion_template', 'Use a same-origin HTTPS autocomplete URL with one {query} parameter value.');
    default:
      return getMessage('toast_error', '操作失败，请重试。');
  }
}

export { getSiteAutocompleteCopy, getSiteSearchErrorMessage };
