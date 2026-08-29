'use client';

import { useEffect, ReactNode } from 'react';
import i18n from '@/lib/i18n';

export function I18nProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Initialize i18n on client side only
    if (!i18n.isInitialized) {
      i18n.init({
        lng: localStorage.getItem('language') || 'en',
        fallbackLng: 'en',
      });
    }

    const savedLang = localStorage.getItem('language') || i18n.language || 'en';
    i18n.changeLanguage(savedLang);

    // Keep the app in LTR layout for dashboard / admin screens, while still tracking the language.
    const htmlElement = document.documentElement;
    htmlElement.lang = savedLang;
    htmlElement.dir = 'ltr';

    const bodyElement = document.body;
    bodyElement.dir = 'ltr';
    bodyElement.classList.toggle('font-persian', savedLang === 'fa');

    const handleLanguageChange = (lng: string) => {
      localStorage.setItem('language', lng);
      htmlElement.lang = lng;
      htmlElement.dir = 'ltr';

      bodyElement.dir = 'ltr';
      bodyElement.classList.toggle('font-persian', lng === 'fa');
    };

    i18n.on('languageChanged', handleLanguageChange);

    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, []);

  return <>{children}</>;
}
