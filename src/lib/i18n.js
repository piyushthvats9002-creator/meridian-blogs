export const SUPPORTED_LOCALES = ['en', 'hi'];
export const DEFAULT_LOCALE = 'en';
export const LOCALE_COOKIE_NAME = 'MERIDIAN_LOCALE';

export const LOCALE_META = {
  en: { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  hi: { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
};

/**
 * Normalizes any candidate locale string to a supported locale.
 * @param {string | undefined | null} raw
 * @returns {'en' | 'hi'}
 */
export function resolveLocale(raw) {
  if (!raw || typeof raw !== 'string') return DEFAULT_LOCALE;
  const base = raw.toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_LOCALES.includes(base) ? base : DEFAULT_LOCALE;
}
