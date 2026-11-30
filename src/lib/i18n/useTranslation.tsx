'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { SupportedLanguage } from '../types';
import { TranslationSchema, LanguageMeta } from './types';
import { getTranslation, TRANSLATIONS } from './translations';
import { getLanguageMeta, SUPPORTED_LANGUAGES } from './languages';

interface TranslationContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationSchema;
  dir: 'ltr' | 'rtl';
  languageMeta: LanguageMeta;
  currentLanguageMeta: LanguageMeta;
  allLanguages: LanguageMeta[];
}

const TranslationContext = createContext<TranslationContextType | null>(null);

const STORAGE_KEY = 'haq_selected_language';

export function TranslationProvider({
  children,
  initialLanguage = 'en'
}: {
  children: ReactNode;
  initialLanguage?: SupportedLanguage;
}) {
  const [language, setLanguageState] = useState<SupportedLanguage>(initialLanguage);

  // Load persisted language from localStorage on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as SupportedLanguage | null;
      if (saved && TRANSLATIONS[saved]) {
        setLanguageState(saved);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Ignore localStorage errors
      }
    }
  };

  const languageMeta = useMemo(() => getLanguageMeta(language), [language]);
  const t = useMemo(() => getTranslation(language), [language]);
  const dir = languageMeta.dir;

  // Dynamically update document dir and lang for accessibility and RTL
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = languageMeta.speechLocale;
    document.documentElement.dir = dir;
    if (dir === 'rtl') {
      document.body.classList.add('rtl-mode');
    } else {
      document.body.classList.remove('rtl-mode');
    }
  }, [languageMeta, dir]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
      dir,
      languageMeta,
      currentLanguageMeta: languageMeta,
      allLanguages: SUPPORTED_LANGUAGES
    }),
    [language, t, dir, languageMeta]
  );

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(TranslationContext);
  if (!context) {
    // Fallback if rendered outside provider
    const t = getTranslation('en');
    const languageMeta = getLanguageMeta('en');
    return {
      language: 'en' as SupportedLanguage,
      setLanguage: () => {},
      t,
      dir: 'ltr' as const,
      languageMeta,
      currentLanguageMeta: languageMeta,
      allLanguages: SUPPORTED_LANGUAGES
    };
  }
  return context;
}
