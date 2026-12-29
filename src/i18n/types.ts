export type LanguageCode = 'ar' | 'en' | 'fr' | 'ml' | 'ur';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  arabicName: string;
  shortCode: string;
  dir: 'rtl' | 'ltr';
  intlLocale: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  {
    code: 'ar',
    nativeName: 'العربية',
    englishName: 'Arabic',
    arabicName: 'العربية',
    shortCode: 'ع',
    dir: 'rtl',
    intlLocale: 'ar-SA-u-nu-latn',
  },
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    arabicName: 'الإنجليزية',
    shortCode: 'EN',
    dir: 'ltr',
    intlLocale: 'en-US',
  },
  {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    arabicName: 'الفرنسية',
    shortCode: 'FR',
    dir: 'ltr',
    intlLocale: 'fr-FR',
  },
  {
    code: 'ml',
    nativeName: 'മലയാളം',
    englishName: 'Malayalam',
    arabicName: 'الماليبارية',
    shortCode: 'ML',
    dir: 'ltr',
    intlLocale: 'ml-IN',
  },
  {
    code: 'ur',
    nativeName: 'اردو',
    englishName: 'Urdu',
    arabicName: 'الأوردية',
    shortCode: 'UR',
    dir: 'rtl',
    intlLocale: 'ur-PK-u-nu-latn',
  },
];

export const LANGUAGE_MAP: Record<LanguageCode, LanguageMeta> = SUPPORTED_LANGUAGES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LanguageCode, LanguageMeta>
);

export function isValidLanguageCode(value: string | null | undefined): value is LanguageCode {
  return value === 'ar' || value === 'en' || value === 'fr' || value === 'ml' || value === 'ur';
}
