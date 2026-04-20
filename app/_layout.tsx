import 'react-native-gesture-handler';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import {
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  Montserrat_800ExtraBold,
} from '@expo-google-fonts/montserrat';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import { getDatabase } from '@/src/db/client';
import { runIntegrityChecks } from '@/src/db/integrity';
import { ToastProvider } from '@/src/components/ui/ToastProvider';
import { ColorSchemeProvider } from '@/src/theme/ColorSchemeProvider';
import { fontFamily } from '@/src/theme/typography';
import { darkTokens, lightTokens } from '@/src/theme/tokens';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    ...FontAwesome.font,
  });
  const [dbReady, setDbReady] = useState(false);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }));

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    getDatabase()
      .then(async (db) => {
        if (__DEV__) {
          const report = await runIntegrityChecks(db);
          if (
            !report.integrityCheckOk ||
            report.foreignKeyIssues > 0 ||
            report.teeSetShapeIssues > 0 ||
            report.roundShapeIssues > 0
          ) {
            console.warn('Database integrity issues detected', report);
          }
        }
        if (!cancelled) {
          setStartupError(null);
          setDbReady(true);
        }
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) {
          const message = e instanceof Error ? e.message : 'Unknown database initialization error';
          setStartupError(message);
          setDbReady(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loaded]);

  useEffect(() => {
    if (loaded && dbReady) {
      SplashScreen.hideAsync();
    }
  }, [loaded, dbReady]);

  if (!loaded || !dbReady) {
    if (loaded && startupError) {
      return (
        <SafeAreaProvider>
          <View style={styles.errorWrap}>
            <Text style={styles.errorTitle}>Database startup failed</Text>
            <Text style={styles.errorBody}>
              The app blocked startup to avoid using an unsafe local database state. Restart the app,
              and if this persists, reinstall or restore from a known-good backup.
            </Text>
            <Text style={styles.errorBody}>{startupError}</Text>
          </View>
        </SafeAreaProvider>
      );
    }
    return null;
  }

  return (
    <SafeAreaProvider>
      <ColorSchemeProvider>
        <QueryClientProvider client={queryClient}>
          <RootLayoutNav />
        </QueryClientProvider>
      </ColorSchemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 10,
  },
  errorTitle: {
    fontFamily: fontFamily.headingBold,
    fontSize: 20,
  },
  errorBody: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.9,
  },
});

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const t = colorScheme === 'dark' ? darkTokens : lightTokens;
  const navTheme =
    colorScheme === 'dark'
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            primary: t.primary,
            background: t.canvas,
            card: t.canvas,
            text: t.text,
            border: t.border,
            notification: t.danger,
          },
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            primary: t.primary,
            background: t.canvas,
            card: t.canvas,
            text: t.text,
            border: t.border,
            notification: t.danger,
          },
        };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navTheme}>
        <ToastProvider>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: t.canvas },
              headerTintColor: t.text,
              headerTitleStyle: {
                fontFamily: fontFamily.headingBold,
                fontSize: 17,
                fontWeight: '700',
                color: t.text,
              },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: t.canvas },
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
        </ToastProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
