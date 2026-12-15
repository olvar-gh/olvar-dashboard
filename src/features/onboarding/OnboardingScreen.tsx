import { useEffect, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { IconBadge, moodLabelFallback, PlantAvatar } from '@/components/agent';
import { Enter, timing, useReduceMotion } from '@/components/motion';
import { useMood, usePlant } from '@/data';
import { boxShadow, colors, elevation, motion, typography } from '@/theme';

import { Actions, useDesktopLayout } from './Actions';

type OnboardingScreenProps = {
  name: string;
  onStart: () => void;
  onSkip: () => void;
};

const features = [
  { icon: 'water', glyph: 20, tint: colors.data.waterTint, text: "I tell you when I'm thirsty, cold or need light." },
  { icon: 'bell', glyph: 32, tint: colors.brand.sageTint, text: 'I only message you when it matters.' },
  { icon: 'sprout', glyph: 26, tint: colors.brand.sageTint, text: 'Log care in one tap, right in our chat.' },
] as const;

export function OnboardingScreen({ name, onStart, onSkip }: OnboardingScreenProps) {
  const desktop = useDesktopLayout();
  const reduced = useReduceMotion();
  const species = usePlant().data?.profile.common_name.trim().toLowerCase();
  const mood = useMood().data?.mood;
  const opacity = useSharedValue(1);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const exit = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (exit.current !== null) clearTimeout(exit.current);
  }, []);

  function finish(done: () => void) {
    if (exit.current !== null) return;
    const duration = reduced ? motion.reducedMotion.fade : motion.duration.base;
    opacity.set(withTiming(0, timing(duration, 'outSoft')));
    exit.current = setTimeout(done, duration);
  }

  const content = (
    <Animated.View testID="onboarding-screen" style={[styles.content, desktop && styles.card, fade]}>
      <Enter kind="hero" style={styles.hero}>
        <PlantAvatar
          size={160}
          mood={mood}
          accessibilityLabel={mood ? `${name}, ${moodLabelFallback[mood]}` : name}
        />
      </Enter>
      <Enter kind="message" delay={reduced ? 0 : 120} style={styles.intro}>
        <Text accessibilityRole="header" style={styles.title}>{`Hi, I'm ${name}`}</Text>
        <Text style={styles.body}>
          {species ? `I'm your ${species}. ` : ''}My sensor tells me how I feel, and I&apos;ll message you when I need something.
        </Text>
      </Enter>
      <View style={styles.features}>
        {features.map(({ icon, glyph, tint, text }, index) => (
          <Enter key={icon} kind="message" delay={reduced ? 0 : 200 + motion.burstDelay(index)} style={styles.row}>
            <IconBadge icon={icon} size={40} glyph={glyph} tint={tint} color={colors.brand.olive} />
            <Text style={styles.feature}>{text}</Text>
          </Enter>
        ))}
      </View>
      <Actions
        primary={{ label: `Say hello to ${name}`, onPress: () => finish(onStart), testID: 'onboarding-start' }}
        secondary={{ label: 'Not now', onPress: () => finish(onSkip), testID: 'onboarding-skip' }}
      />
    </Animated.View>
  );

  if (Platform.OS === 'web') return <View style={[styles.center, styles.web]}>{content}</View>;
  return <ScrollView contentContainerStyle={[styles.center, styles.native]}>{content}</ScrollView>;
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg.canvas },
  native: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
  web: { paddingBottom: 76 },
  content: { width: '100%', maxWidth: 448, gap: 16 },
  card: {
    maxWidth: 562,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: 28,
    paddingHorizontal: 56,
    paddingTop: 48,
    paddingBottom: 40,
    boxShadow: boxShadow(elevation.floating),
  },
  hero: { alignSelf: 'center' },
  intro: { gap: 16 },
  title: { ...typography.iosLargeTitle, color: colors.text.primary, textAlign: 'center' },
  body: { ...typography.iosBody, color: colors.text.secondary, textAlign: 'center' },
  features: { gap: 14, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  feature: { ...typography.iosSubheadline, color: colors.text.primary, flex: 1 },
});
