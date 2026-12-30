export interface LocaleDef {
  code: string;
  label: string;
  english: string;
  dir: 'ltr' | 'rtl';
  hreflang: string;
}

export const LOCALES: LocaleDef[] = [
  { code: 'en', label: 'English', english: 'English', dir: 'ltr', hreflang: 'en' },
  { code: 'es', label: 'Español', english: 'Spanish', dir: 'ltr', hreflang: 'es' },
  { code: 'de', label: 'Deutsch', english: 'German', dir: 'ltr', hreflang: 'de' },
  { code: 'pt', label: 'Português', english: 'Portuguese', dir: 'ltr', hreflang: 'pt' },
  { code: 'fr', label: 'Français', english: 'French', dir: 'ltr', hreflang: 'fr' },
  { code: 'ar', label: 'العربية', english: 'Arabic', dir: 'rtl', hreflang: 'ar' },
  { code: 'ru', label: 'Русский', english: 'Russian', dir: 'ltr', hreflang: 'ru' },
  { code: 'ja', label: '日本語', english: 'Japanese', dir: 'ltr', hreflang: 'ja' },
  { code: 'ko', label: '한국어', english: 'Korean', dir: 'ltr', hreflang: 'ko' },
  { code: 'it', label: 'Italiano', english: 'Italian', dir: 'ltr', hreflang: 'it' },
  { code: 'tr', label: 'Türkçe', english: 'Turkish', dir: 'ltr', hreflang: 'tr' },
  { code: 'vi', label: 'Tiếng Việt', english: 'Vietnamese', dir: 'ltr', hreflang: 'vi' },
  { code: 'id', label: 'Bahasa Indonesia', english: 'Indonesian', dir: 'ltr', hreflang: 'id' },
  { code: 'th', label: 'ไทย', english: 'Thai', dir: 'ltr', hreflang: 'th' },
];

export const DEFAULT_LOCALE = 'en';
export const LOCALE_CODES = LOCALES.map((l) => l.code);

export function getLocale(code: string): LocaleDef {
  return LOCALES.find((l) => l.code === code) ?? LOCALES[0];
}

export function isLocale(code: string): boolean {
  return LOCALE_CODES.includes(code);
}

export function localizedPath(lang: string, path = ''): string {
  const clean = path.replace(/^\/+/, '').replace(/\/+$/, '');
  return `/${lang}/${clean}`.replace(/\/+$/, '') + '/';
}
