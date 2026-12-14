import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  LOCALES,
  TRANSLATIONS,
  isLanguage,
  type Language,
  type TranslationKey,
} from "./translations";

const STORAGE_KEY = "sia-language";

type Params = Record<string, string | number>;

type I18n = {
  language: Language;
  locale: string;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, params?: Params) => string;
  /** For names that come from saved data: translated when known, else the fallback. */
  tName: (key: string, fallback: string) => string;
  formatNumber: (value: number, maximumFractionDigits?: number) => string;
};

const I18nContext = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLanguage(saved)) setLanguageState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo<I18n>(() => {
    const dict = TRANSLATIONS[language];
    const locale = LOCALES[language];
    return {
      language,
      locale,
      setLanguage,
      t: (key, params) => {
        let text: string = dict[key];
        if (params) {
          for (const [name, v] of Object.entries(params)) {
            text = text.replaceAll(`{${name}}`, String(v));
          }
        }
        return text;
      },
      tName: (key, fallback) => (dict as Record<string, string>)[key] ?? fallback,
      formatNumber: (v, maximumFractionDigits = 0) =>
        new Intl.NumberFormat("en-IN", { maximumFractionDigits }).format(v),
    };
  }, [language, setLanguage]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside LanguageProvider");
  return ctx;
}
