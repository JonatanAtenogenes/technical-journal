import type { Locale } from 'next-intl';

// Translation tables (project_i18n, series_i18n) are embedded as arrays
// with one row per locale. Returns the row for `locale`, or undefined
// when that translation doesn't exist.
export function pickTranslation<T extends { locale: Locale }>(
  rows: T[],
  locale: Locale,
): T | undefined {
  return rows.find((row) => row.locale === locale);
}
