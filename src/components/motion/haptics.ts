import * as Haptics from 'expo-haptics';

export type HapticKind =
  | 'selection'
  | 'impactLight'
  | 'success'
  | 'error';

export function haptic(kind: HapticKind): void {
  let pending: Promise<void>;
  switch (kind) {
    case 'selection':
      pending = Haptics.selectionAsync();
      break;
    case 'impactLight':
      pending = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'success':
      pending = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
    case 'error':
      pending = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      break;
  }
  pending.catch(() => undefined);
}
