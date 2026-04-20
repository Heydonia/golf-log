import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance } from 'react-native';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

type Ctx = {
  preference: ColorSchemePreference;
  setPreference: (p: ColorSchemePreference) => Promise<void>;
  colorScheme: 'light' | 'dark';
};

const STORAGE_KEY = 'golf_log_color_scheme_preference';

const ColorSchemeContext = createContext<Ctx | null>(null);

function parseSaved(raw: string | null): ColorSchemePreference | null {
  if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  return null;
}

function resolveAppearance(): 'light' | 'dark' {
  const c = Appearance.getColorScheme();
  return c === 'dark' ? 'dark' : 'light';
}

export function ColorSchemeProvider(props: PropsWithChildren) {
  const [preference, setPreferenceState] = useState<ColorSchemePreference>('light');
  const [hydrated, setHydrated] = useState(false);
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(resolveAppearance);

  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      const parsed = parseSaved(raw);
      if (parsed) setPreferenceState(parsed);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => sub.remove();
  }, []);

  const colorScheme = useMemo<'light' | 'dark'>(() => {
    if (preference === 'system') return systemScheme;
    return preference;
  }, [preference, systemScheme]);

  useEffect(() => {
    if (!hydrated) return;
    if (preference === 'system') {
      Appearance.setColorScheme(null);
    } else {
      Appearance.setColorScheme(preference);
    }
  }, [preference, hydrated]);

  const setPreference = useCallback(async (p: ColorSchemePreference) => {
    setPreferenceState(p);
    await AsyncStorage.setItem(STORAGE_KEY, p);
  }, []);

  const value = useMemo(
    () => ({ preference, setPreference, colorScheme }),
    [preference, setPreference, colorScheme],
  );

  return <ColorSchemeContext.Provider value={value}>{props.children}</ColorSchemeContext.Provider>;
}

/** Resolved light/dark for tokens, navigation, and Themed. */
export function useResolvedColorScheme(): 'light' | 'dark' {
  const ctx = useContext(ColorSchemeContext);
  return ctx?.colorScheme ?? 'light';
}

export function useColorSchemePreference(): Pick<Ctx, 'preference' | 'setPreference'> {
  const ctx = useContext(ColorSchemeContext);
  if (!ctx) {
    throw new Error('useColorSchemePreference must be used within ColorSchemeProvider');
  }
  return { preference: ctx.preference, setPreference: ctx.setPreference };
}
