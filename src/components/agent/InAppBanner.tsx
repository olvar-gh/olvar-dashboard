import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { Crossfade, Enter, exiting, MotionPressable, useReduceMotion } from '@/components/motion';
import OlvarMark from '@/components/shell/assets/OlvarMark';
import { agentRadius, boxShadow, colors, elevation, motion, typography } from '@/theme';

export type InAppBannerProps = {
  visible: boolean;
  title: string;
  body: string;
  time?: string;
  onPress?: () => void;
  onDismiss: () => void;
  bannerKey?: string;
  autoDismissMs?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export type BannerPauseReason = 'pointer' | 'focus' | 'press';

export function withPauseReason(reasons: ReadonlySet<BannerPauseReason>, reason: BannerPauseReason, active: boolean): ReadonlySet<BannerPauseReason> {
  if (reasons.has(reason) === active) return reasons;
  const next = new Set(reasons);
  if (active) next.add(reason);
  else next.delete(reason);
  return next;
}

const NO_PAUSE: ReadonlySet<BannerPauseReason> = new Set();

export type BannerPauseState = { session: string | null; reasons: ReadonlySet<BannerPauseReason> };

const SHOWN_WITHOUT_KEY = 'shown';

export function bannerSession(visible: boolean, bannerKey: string | undefined): string | null {
  return visible ? (bannerKey ?? SHOWN_WITHOUT_KEY) : null;
}

export function pauseStateFor(state: BannerPauseState, session: string | null): BannerPauseState {
  return state.session === session ? state : { session, reasons: NO_PAUSE };
}

type FocusTarget = { focus: (options?: { preventScroll?: boolean }) => void; isConnected?: boolean };

type BannerNode = {
  contains: (other: unknown) => boolean;
  addEventListener: (type: string, listener: (event: never) => void) => void;
  removeEventListener: (type: string, listener: (event: never) => void) => void;
};

type BannerKeyEvent = { key: string; isComposing?: boolean; keyCode?: number; preventDefault: () => void };

const IME_PROCESS_KEY_CODE = 229;

export function bannerEscapes(event: Pick<BannerKeyEvent, 'key' | 'isComposing' | 'keyCode'>): boolean {
  return event.key === 'Escape' && event.isComposing !== true && event.keyCode !== IME_PROCESS_KEY_CODE;
}

export function focusReturnTarget(previous: unknown, banner: BannerNode): FocusTarget | null {
  const candidate = previous as FocusTarget | null;
  if (!candidate || typeof candidate.focus !== 'function') return null;
  if (candidate.isConnected === false || banner.contains(candidate)) return null;
  return candidate;
}

function isBannerNode(value: unknown): value is BannerNode {
  return !!value && typeof (value as BannerNode).addEventListener === 'function' && typeof (value as BannerNode).contains === 'function';
}

function useWebFocusReturn(visible: boolean, onEscape: () => void) {
  const bannerRef = useRef<ComponentRef<typeof View>>(null);
  const returnTo = useRef<FocusTarget | null>(null);
  const escape = useRef(onEscape);
  useEffect(() => {
    escape.current = onEscape;
  });
  const handBack = () => {
    const root = bannerRef.current as unknown;
    const target = returnTo.current;
    returnTo.current = null;
    if (!isBannerNode(root) || typeof document === 'undefined' || !root.contains(document.activeElement)) return;
    if (target && target.isConnected !== false) target.focus({ preventScroll: true });
  };
  useEffect(() => {
    const root = bannerRef.current as unknown;
    if (Platform.OS !== 'web' || !visible || !isBannerNode(root)) return;
    const onFocusIn = (event: { relatedTarget: unknown }) => {
      const target = focusReturnTarget(event.relatedTarget, root);
      if (target) returnTo.current = target;
    };
    const onKeyDown = (event: BannerKeyEvent) => {
      if (!bannerEscapes(event)) return;
      event.preventDefault();
      handBack();
      escape.current();
    };
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('keydown', onKeyDown);
    return () => {
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('keydown', onKeyDown);
    };
  }, [visible]);
  return { bannerRef, handBack };
}

export function InAppBanner({ visible, title, body, time = 'now', onPress, onDismiss, bannerKey, autoDismissMs = motion.delay.bannerDismiss, style, testID }: InAppBannerProps) {
  const reduced = useReduceMotion();
  const session = bannerSession(visible, bannerKey);
  const [pauseState, setPauseState] = useState<BannerPauseState>(() => ({ session, reasons: NO_PAUSE }));
  const current = pauseStateFor(pauseState, session);
  if (current !== pauseState) setPauseState(current);
  const paused = current.reasons.size > 0;
  const pause = (reason: BannerPauseReason, active: boolean) =>
    setPauseState((state) => {
      const live = pauseStateFor(state, session);
      const reasons = withPauseReason(live.reasons, reason, active);
      return reasons === live.reasons ? live : { session, reasons };
    });
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });

  useEffect(() => {
    if (!visible || paused) return;
    const timer = setTimeout(() => dismiss.current(), autoDismissMs);
    return () => clearTimeout(timer);
  }, [visible, paused, body, session, autoDismissMs]);

  const { bannerRef, handBack } = useWebFocusReturn(visible, () => dismiss.current());

  useEffect(() => {
    if (visible) AccessibilityInfo.announceForAccessibility?.(`${title}: ${body}`);
  }, [visible, title, body]);

  const touchY = useRef<number | null>(null);
  const swipe =
    Platform.OS === 'web'
      ? {}
      : {
          onTouchStart: (e: GestureResponderEvent) => {
            touchY.current = e.nativeEvent.pageY;
          },
          onTouchEnd: (e: GestureResponderEvent) => {
            const start = touchY.current;
            touchY.current = null;
            if (start !== null && e.nativeEvent.pageY - start < -24) onDismiss();
          },
        };

  if (!visible) return null;
  return (
    <Animated.View
      ref={bannerRef}
      testID={testID}
      exiting={exiting('banner', { reduced })}
      style={[styles.wrap, style]}
      {...swipe}
    >
      <Enter kind="banner">
        <MotionPressable
          accessibilityLabel={`${title}: ${body}`}
          accessibilityHint="Opens the conversation"
          onPress={() => {
            onPress?.();
            handBack();
            onDismiss();
          }}
          onPressIn={() => pause('press', true)}
          onPressOut={() => pause('press', false)}
          onHoverIn={() => pause('pointer', true)}
          onHoverOut={() => pause('pointer', false)}
          onFocus={() => pause('focus', true)}
          onBlur={() => pause('focus', false)}
          pressScale="card"
          style={styles.card}
        >
          <View aria-hidden style={styles.appIcon}>
            <OlvarMark width={18.664} height={23.56} style={styles.mark} />
          </View>
          <View style={styles.text}>
            <View style={styles.titleRow}>
              <Text numberOfLines={1} style={styles.title}>
                {title}
              </Text>
              <Text style={styles.time}>{time}</Text>
            </View>
            <Crossfade contentKey={body}>
              <Text numberOfLines={4} style={styles.body}>
                {body}
              </Text>
            </Crossfade>
          </View>
        </MotionPressable>
      </Enter>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 370 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingLeft: 14,
    paddingRight: 16,
    paddingVertical: 14,
    borderRadius: agentRadius.pushNotification,
    backgroundColor: colors.surface.card,
    boxShadow: boxShadow(elevation.floating),
  },
  appIcon: { width: 38, height: 38, borderRadius: agentRadius.appIcon, backgroundColor: colors.brand.sageTint, overflow: 'hidden' },
  mark: { position: 'absolute', left: 9.67, top: 7.22 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { ...typography.iosSubheadlineEmphasized, color: colors.text.primary, flex: 1 },
  time: { ...typography.iosFootnote, color: colors.text.secondary },
  body: { ...typography.iosSubheadline, color: colors.text.primary },
});
