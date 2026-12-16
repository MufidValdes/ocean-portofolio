/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { PortfolioLanguage, ThemeMode, ViewMode } from '../types/content';
import { useContent } from './ContentContext';

interface PreferencesContextType {
  language: PortfolioLanguage;
  setLanguage: (lang: PortfolioLanguage) => void;
  toggleLanguage: () => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  resolvedTheme: 'light' | 'dark';
  cycleTheme: () => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
}

const PreferencesContext = createContext<PreferencesContextType | null>(null);

const LANG_STORAGE_KEY = 'portfolio_pref_language';
const THEME_STORAGE_KEY = 'portfolio_pref_theme';
const VIEW_STORAGE_KEY = 'portfolio_pref_view';

function readStored<T extends string>(key: string, allowed: readonly T[]): T | null {
  try {
    const val = window.localStorage.getItem(key);
    if (val && (allowed as readonly string[]).includes(val)) {
      return val as T;
    }
  } catch {
    // ignore storage failures in restricted contexts
  }
  return null;
}

function writeStored(key: string, val: string): void {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // ignore
  }
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useContent();

  const [hasUserLangOverride, setHasUserLangOverride] = useState<boolean>(
    () => readStored(LANG_STORAGE_KEY, ['id', 'en'] as const) !== null
  );
  const [hasUserThemeOverride, setHasUserThemeOverride] = useState<boolean>(
    () => readStored(THEME_STORAGE_KEY, ['system', 'light', 'dark'] as const) !== null
  );
  const [hasUserViewOverride, setHasUserViewOverride] = useState<boolean>(
    () => readStored(VIEW_STORAGE_KEY, ['classic', 'ocean'] as const) !== null
  );

  const [language, setLanguageState] = useState<PortfolioLanguage>(
    () =>
      readStored(LANG_STORAGE_KEY, ['id', 'en'] as const) ||
      settings.defaultLanguage ||
      'id'
  );

  const [themeMode, setThemeModeState] = useState<ThemeMode>(
    () =>
      readStored(THEME_STORAGE_KEY, ['system', 'light', 'dark'] as const) ||
      settings.defaultTheme ||
      'system'
  );

  const [viewMode, setViewModeState] = useState<ViewMode>(
    () =>
      readStored(VIEW_STORAGE_KEY, ['classic', 'ocean'] as const) ||
      settings.defaultViewMode ||
      'classic'
  );

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Listen to OS/browser dark mode preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    setSystemPrefersDark(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Sync admin defaults when no explicit visitor override is set
  useEffect(() => {
    if (!hasUserLangOverride && settings.defaultLanguage) {
      setLanguageState(settings.defaultLanguage);
    }
  }, [hasUserLangOverride, settings.defaultLanguage]);

  useEffect(() => {
    if (!hasUserThemeOverride && settings.defaultTheme) {
      setThemeModeState(settings.defaultTheme);
    }
  }, [hasUserThemeOverride, settings.defaultTheme]);

  useEffect(() => {
    if (!hasUserViewOverride && settings.defaultViewMode) {
      setViewModeState(settings.defaultViewMode);
    }
  }, [hasUserViewOverride, settings.defaultViewMode]);

  const resolvedTheme: 'light' | 'dark' = useMemo(() => {
    if (themeMode === 'system') {
      return systemPrefersDark ? 'dark' : 'light';
    }
    return themeMode;
  }, [themeMode, systemPrefersDark]);

  // Apply .dark class and color-scheme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [resolvedTheme]);

  // Keep <html lang="..."> synced
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: PortfolioLanguage) => {
    setHasUserLangOverride(true);
    setLanguageState(lang);
    writeStored(LANG_STORAGE_KEY, lang);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'id' ? 'en' : 'id');
  };

  const setThemeMode = (mode: ThemeMode) => {
    setHasUserThemeOverride(true);
    setThemeModeState(mode);
    writeStored(THEME_STORAGE_KEY, mode);
  };

  const cycleTheme = () => {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    const idx = order.indexOf(themeMode);
    setThemeMode(order[(idx + 1) % order.length]);
  };

  const setViewMode = (mode: ViewMode) => {
    setHasUserViewOverride(true);
    setViewModeState(mode);
    writeStored(VIEW_STORAGE_KEY, mode);
  };

  const toggleViewMode = () => {
    setViewMode(viewMode === 'classic' ? 'ocean' : 'classic');
  };

  return (
    <PreferencesContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        themeMode,
        setThemeMode,
        resolvedTheme,
        cycleTheme,
        viewMode,
        setViewMode,
        toggleViewMode,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextType {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
