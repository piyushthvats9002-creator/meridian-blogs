'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'meridian-theme';
const ThemeContext = createContext({
  theme: 'system',
  resolvedTheme: 'light',
  setTheme: () => {},
});

/**
 * Tiny blocking script injected in <head> to prevent theme flash on first paint.
 */
export const THEME_INIT_SCRIPT = `
(function(){
  try {
    var stored = localStorage.getItem('${STORAGE_KEY}') || 'system';
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored === 'dark' || (stored === 'system' && prefersDark);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  } catch (e) {}
})();
`;

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState('system');
  const [resolvedTheme, setResolvedTheme] = useState('light');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) || 'system';
    setThemeState(saved);

    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = (mode) => {
      const dark = mode === 'dark' || (mode === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
      setResolvedTheme(dark ? 'dark' : 'light');
    };

    applyTheme(saved);

    const handleMediaChange = () => {
      const current = localStorage.getItem(STORAGE_KEY) || 'system';
      if (current === 'system') applyTheme('system');
    };

    media.addEventListener('change', handleMediaChange);
    return () => media.removeEventListener('change', handleMediaChange);
  }, []);

  const setTheme = (nextTheme) => {
    const valid = ['light', 'dark', 'system'].includes(nextTheme) ? nextTheme : 'system';
    setThemeState(valid);
    localStorage.setItem(STORAGE_KEY, valid);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = valid === 'dark' || (valid === 'system' && prefersDark);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    setResolvedTheme(dark ? 'dark' : 'light');
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
