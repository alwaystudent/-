import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translate, type AllTranslationKey } from './helpers';
import { isValidLanguageCode, LANGUAGE_MAP, type LanguageCode, type LanguageMeta } from './types';

const STORAGE_KEY = 'quran_app_language_v1';

interface I18nContextValue {
  lang: LanguageCode;
  meta: LanguageMeta;
  dir: 'rtl' | 'ltr';
  isRTL: boolean;
  setLang: (next: LanguageCode) => void;
  t: (key: AllTranslationKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isValidLanguageCode(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'ar';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(readInitialLanguage);

  const setLang = useCallback((next: LanguageCode) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const meta = LANGUAGE_MAP[lang];

  useEffect(() => {
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
    document.title = translate(meta.code, 'app.fullName');
  }, [meta]);

  const t = useCallback(
    (key: AllTranslationKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      meta,
      dir: meta.dir,
      isRTL: meta.dir === 'rtl',
      setLang,
      t,
    }),
    [lang, meta, setLang, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
