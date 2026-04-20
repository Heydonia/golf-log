import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColorScheme } from '@/components/useColorScheme';
import { darkTokens, lightTokens } from '@/src/theme/tokens';
import { fontFamily } from '@/src/theme/typography';

type ToastContextValue = {
  showSuccess: (message: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}

export function ToastProvider(props: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const t = colorScheme === 'dark' ? darkTokens : lightTokens;

  const opacity = useRef(new Animated.Value(0)).current;
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);
  const toastId = useRef(0);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showSuccess = useCallback(
    (message: string) => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
      toastId.current += 1;
      const id = toastId.current;
      opacity.stopAnimation();
      opacity.setValue(0);
      setToast({ message, id });
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();

      hideTimer.current = setTimeout(() => {
        Animated.timing(opacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished) {
            setToast((cur) => (cur?.id === id ? null : cur));
          }
        });
        hideTimer.current = null;
      }, 2300);
    },
    [opacity],
  );

  const value = useMemo(() => ({ showSuccess }), [showSuccess]);

  return (
    <ToastContext.Provider value={value}>
      {props.children}
      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.host,
            {
              paddingTop: insets.top + 10,
              opacity,
            },
          ]}>
          <View style={[styles.banner, { backgroundColor: t.primary, shadowColor: t.shadowColor }]}>
            <Text style={[styles.text, { color: t.textInverse }]} numberOfLines={2}>
              {toast.message}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-start',
    zIndex: 9999,
  },
  banner: {
    maxWidth: '92%',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  text: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
  },
});
