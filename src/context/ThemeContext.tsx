import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { AppPalette, DARK_PALETTE, LIGHT_PALETTE } from '../constants/theme';
import { secureStorage } from '../storage/secureStorage';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeMode;
  colors: AppPalette;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  colors: LIGHT_PALETTE,
  toggleTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<ThemeMode>(systemScheme === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    secureStorage.getTheme().then((saved) => {
      if (saved) {
        setTheme(saved);
      } else if (systemScheme === 'dark' || systemScheme === 'light') {
        setTheme(systemScheme);
      }
    });
  }, [systemScheme]);

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    secureStorage.setTheme(next).catch(() => {});
  };

  const colors = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
