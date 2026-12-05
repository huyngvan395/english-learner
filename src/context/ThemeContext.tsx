import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppTheme = 'dark' | 'light';
export type ThemePreference = 'light' | 'dark' | 'system';
export type MotionPreference = 'full' | 'reduced';

const THEME_STORAGE_KEY = 'tmh_theme_v1';
const MOTION_STORAGE_KEY = 'tmh_motion_pref_v1';

interface ThemeContextValue {
  /** Resolved concrete theme currently applied ('light' | 'dark') */
  theme: AppTheme;
  /** User preference ('light' | 'dark' | 'system') */
  themePreference: ThemePreference;
  motionPreference: MotionPreference;
  isDark: boolean;
  isLight: boolean;
  setTheme: (next: ThemePreference) => void;
  setMotionPreference: (next: MotionPreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): AppTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function readInitialThemePreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'dark';
}

function readInitialMotionPreference(): MotionPreference {
  try {
    const saved = localStorage.getItem(MOTION_STORAGE_KEY);
    if (saved === 'reduced' || saved === 'full') return saved;
  } catch {
    // Ignore storage errors
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'reduced';
  }
  return 'full';
}

function applyThemeToDocument(theme: AppTheme) {
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(theme);
  root.style.colorScheme = theme;
}

function applyMotionToDocument(motion: MotionPreference) {
  const root = document.documentElement;
  if (motion === 'reduced') {
    root.dataset.motion = 'reduced';
  } else {
    delete root.dataset.motion;
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() =>
    readInitialThemePreference()
  );
  const [systemTheme, setSystemTheme] = useState<AppTheme>(() => getSystemTheme());
  const [motionPreference, setMotionPreferenceState] = useState<MotionPreference>(() =>
    readInitialMotionPreference()
  );

  const resolvedTheme: AppTheme = themePreference === 'system' ? systemTheme : themePreference;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'light' : 'dark');
    };
    setSystemTheme(mq.matches ? 'light' : 'dark');
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    applyThemeToDocument(resolvedTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      // Ignore storage errors
    }
  }, [resolvedTheme, themePreference]);

  useEffect(() => {
    applyMotionToDocument(motionPreference);
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, motionPreference);
    } catch {
      // Ignore storage errors
    }
  }, [motionPreference]);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemePreferenceState(next);
  }, []);

  const setMotionPreference = useCallback((next: MotionPreference) => {
    setMotionPreferenceState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePreferenceState((prev) => {
      const current = prev === 'system' ? getSystemTheme() : prev;
      return current === 'dark' ? 'light' : 'dark';
    });
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        themePreference,
        motionPreference,
        isDark: resolvedTheme === 'dark',
        isLight: resolvedTheme === 'light',
        setTheme,
        setMotionPreference,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
};
