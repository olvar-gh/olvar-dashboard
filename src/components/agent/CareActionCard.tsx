import { useState } from 'react';
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig, LinearTransition } from 'react-native-reanimated';

import { CheckmarkDraw, Crossfade, ease, useReduceMotion } from '@/components/motion';
import { agentRadius, colors, motion, typography } from '@/theme';

import { PlainButton, PrimaryButton } from './Buttons';
import { careIcon, defaultDevice, IconBadge, type CareKind, type Device } from './shared';

export type CareCardState = 'ask' | 'logging' | 'logged';

export type CareCardAction = {
  label: string;
  onPress: () => void;
  done?: boolean;
};

export type CareActionCardProps = {
  state: CareCardState;
  careKind?: CareKind;
  title: string;
  body?: string;
  primary: CareCardAction;
  secondary?: CareCardAction;
  loggedTitle?: string;
  loggedTime?: string;
  error?: string;
  busy?: boolean;
  device?: Device;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const CARD_WIDTH: Record<Device, number> = { phone: 290, desktop: 360 };

export function CareActionCard({
  state,
  careKind = 'watered',
  title,
  body,
  primary,
  secondary,
  loggedTitle,
  loggedTime,
  error,
  busy = false,
  device = defaultDevice,
  style,
  testID,
}: CareActionCardProps) {
  const reduced = useReduceMotion();
  const [mountedLogged] = useState(state === 'logged');
  const logged = state === 'logged';
  const layout = reduced
    ? undefined
    : Platform.OS === 'web'
      ? LinearTransition.duration(motion.duration.moderate).easing(ease.out)
      : LinearTransition.springify().stiffness(motion.spring.smooth.stiffness).damping(motion.spring.smooth.damping).mass(1);
  const fadeOut = FadeOut.duration(reduced ? motion.reducedMotion.fade : 120);
  const fadeIn = FadeIn.duration(reduced ? motion.reducedMotion.fade : motion.duration.base).delay(reduced ? 0 : motion.delay.innerContent);

  return (
    <Animated.View
      testID={testID}
      layout={layout}
      style={[styles.card, { maxWidth: CARD_WIDTH[device] }, logged ? styles.cardDone : styles.cardAsk, style]}
    >
      <LayoutAnimationConfig skipEntering>
        {logged ? (
          <Animated.View
            key="done"
            entering={mountedLogged ? undefined : fadeIn}
            accessible
            accessibilityRole="text"
            accessibilityLabel={`Logged: ${loggedTitle ?? title}${loggedTime ? `, ${loggedTime}` : ''}`}
            accessibilityLiveRegion="polite"
            style={styles.doneRow}
          >
            <CheckmarkDraw size={36} animate={!mountedLogged} />
            <View style={styles.text}>
              <Text style={styles.caption}>Logged</Text>
              <Text style={styles.title}>{loggedTitle ?? title}</Text>
            </View>
            {loggedTime ? <Text style={styles.caption}>{loggedTime}</Text> : null}
          </Animated.View>
        ) : (
          <Animated.View key="ask" exiting={fadeOut} style={styles.askContent}>
            <View style={styles.header}>
              <IconBadge icon={careIcon[careKind]} size={40} glyph={20} tint={colors.data.waterTint} />
              <View style={styles.text}>
                <Text accessibilityRole="header" style={styles.title}>
                  {title}
                </Text>
                {body ? <Text style={styles.body}>{body}</Text> : null}
              </View>
            </View>
            <View style={styles.actions}>
              <PrimaryButton
                label={primary.label}
                onPress={primary.onPress}
                size="compact"
                loading={state === 'logging' || busy}
                testID={testID && `${testID}-primary`}
              />
              {secondary ? (
                <Crossfade contentKey={secondary.label}>
                  <PlainButton
                    label={secondary.label}
                    onPress={secondary.done ? undefined : secondary.onPress}
                    size="compact"
                    disabled={state === 'logging' || busy}
                    accessibilityHint={secondary.done ? 'Done' : undefined}
                    testID={testID && `${testID}-secondary`}
                  />
                </Crossfade>
              ) : null}
            </View>
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
          </Animated.View>
        )}
      </LayoutAnimationConfig>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', borderRadius: agentRadius.careCard, overflow: 'hidden' },
  cardAsk: { backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.border.subtle, padding: 16 },
  cardDone: { backgroundColor: colors.brand.sageTint, paddingHorizontal: 16, paddingVertical: 14 },
  askContent: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  title: { ...typography.iosSubheadlineEmphasized, color: colors.text.primary },
  body: { ...typography.iosFootnote, color: colors.text.secondary },
  actions: { gap: 8 },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  caption: { ...typography.iosFootnote, color: colors.text.secondary },
  error: { ...typography.iosFootnote, color: colors.status.alert },
});
