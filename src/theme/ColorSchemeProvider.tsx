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
import { Appearance, type ColorSchemeName } from 'react-native';

const STORAGE_KEY = '@golf_log_color_scheme';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

type Ctx = {
  preference: ColorSchemePreference;
  setPreference: (p: ColorSchemePreference) => Promise<void>;
  colorScheme: 'light' | 'dark';
};

const ColorSchemeContext = createContext<Ctx | null>(null);

function normalizeOs(scheme: ColorSchemeName | null | undefined): 'light' | 'dark' {
  return scheme === 'dark' ? 'dark' : 'light';
}

export function ColorSchemeProvider(props: PropsWithChildren) {
  const [preference, setPreferenceState] = useState<ColorSchemePreference>('system');
  const [hydrated, setHydrated] = useState(false);
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(() =>
    normalizeOs(Appearance.getColorScheme()),
  );

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (cancelled) return;
        if (raw === 'light' || raw === 'dark' || raw === 'system') {
          setPreferenceState(raw);
        }
      })
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(normalizeOs(colorScheme));
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (preference === 'system') {
      Appearance.setColorScheme(null);
    } else {
      Appearance.setColorScheme(preference);
    }
  }, [preference, hydrated]);

  const colorScheme = useMemo<'light' | 'dark'>(() => {
    if (preference === 'light') return 'light';
    if (preference === 'dark') return 'dark';
    return systemScheme;
  }, [preference, systemScheme]);

  const setPreference = useCallback(async (p: ColorSchemePreference) => {
    setPreferenceState(p);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, p);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({ preference, setPreference, colorScheme }),
    [preference, setPreference, colorScheme],
  );

  return <ColorSchemeContext.Provider value={value}>{props.children}</ColorSchemeContext.Provider>;
}

/** Resolved light/dark for tokens and Themed components. */
export function useResolvedColorScheme(): 'light' | 'dark' {
  const ctx = useContext(ColorSchemeContext);
  if (!ctx) {
    return normalizeOs(Appearance.getColorScheme());
  }
  return ctx.colorScheme;
}

export function useColorSchemePreference(): Pick<Ctx, 'preference' | 'setPreference'> {
  const ctx = useContext(ColorSchemeContext);
  if (!ctx) {
    return {
      preference: 'system',
      setPreference: async () => {},
    };
  }
  return { preference: ctx.preference, setPreference: ctx.setPreference };
}
