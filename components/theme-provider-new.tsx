'use client';

import React, { createContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Theme, themes, getThemeFromStorage, saveThemeToStorage, applyTheme, refreshThemes, getThemeByName, getCurrentUserId } from '@/lib/themes';
import { usePathname } from 'next/navigation';

interface ThemeContextType {
  currentTheme: Theme;
  setTheme: (theme: Theme) => void;
  themes: Theme[];
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [currentTheme, setCurrentTheme] = useState<Theme>(themes[0]);
  const [themeList, setThemeList] = useState<Theme[]>(() => refreshThemes(getCurrentUserId()));
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const [userId, setUserId] = useState<number | null>(() => getCurrentUserId());

  const resolveDashboardRoot = useCallback(() => {
    if (typeof document === 'undefined') return null;
    return document.querySelector('[data-dashboard-theme-root="true"]') as HTMLElement | null;
  }, []);

  const syncThemeList = useCallback(() => {
    setThemeList(refreshThemes(userId));
  }, [userId]);

  useEffect(() => {
    setUserId(getCurrentUserId());
  }, [pathname]);

  useEffect(() => {
    syncThemeList();
  }, [syncThemeList, pathname, userId]);

  useEffect(() => {
    const root = resolveDashboardRoot();
    if (!root) return;

    const storedTheme = getThemeFromStorage(userId);
    const themeToApply = storedTheme || themeList[0] || themes[0];
    setCurrentTheme(themeToApply);
    applyTheme(themeToApply, root);
    setMounted(true);
  }, [resolveDashboardRoot, themeList, pathname, userId]);

  useEffect(() => {
    if (!mounted) return;

    const storedTheme = getThemeFromStorage(userId);
    const themeToApply = storedTheme || currentTheme;
    const root = resolveDashboardRoot();

    if (pathname.startsWith('/dashboard') && root) {
      applyTheme(themeToApply, root);
    }
  }, [pathname, mounted, currentTheme, resolveDashboardRoot, userId]);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('theme-name-user-') && e.newValue) {
        const newTheme = getThemeByName(e.newValue);
        if (newTheme) {
          setCurrentTheme(newTheme);
          const target = resolveDashboardRoot();
          if (target) {
            applyTheme(newTheme, target);
          }
        }
      }

      if (e.key && e.key.startsWith('user')) {
        setUserId(getCurrentUserId());
      }
    };

    const handleCustomThemesUpdated = () => {
      syncThemeList();
      const saved = getThemeFromStorage(userId);
      if (saved) {
        setCurrentTheme(saved);
        const target = resolveDashboardRoot();
        if (target) applyTheme(saved, target);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('custom-themes-updated', handleCustomThemesUpdated);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('custom-themes-updated', handleCustomThemesUpdated);
    };
  }, [resolveDashboardRoot, syncThemeList]);

  const handleSetTheme = useCallback((theme: Theme) => {
    setCurrentTheme(theme);
    const target = resolveDashboardRoot();
    if (target) {
      applyTheme(theme, target);
    }
    saveThemeToStorage(theme, userId);
    syncThemeList();
  }, [resolveDashboardRoot, syncThemeList, userId]);

  if (!mounted) {
    return <>{children}</>;
  }

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme: handleSetTheme, themes: themeList }}>
      {children}
    </ThemeContext.Provider>
  );
}
