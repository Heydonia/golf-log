import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

function supported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

/** Fire-and-forget; no-ops on web and on failure. */
export function hapticImpactLight(): void {
  if (!supported()) return;
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    /* ignore */
  }
}

export function hapticSuccess(): void {
  if (!supported()) return;
  try {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    /* ignore */
  }
}
