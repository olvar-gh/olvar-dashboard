import { useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ease, SkeletonBlock, useReduceMotion, useSkeletonPhase, type SkeletonPhase } from '@/components/motion';
import { agentLayout, colors, motion } from '@/theme';

export function useSkeletonReveal(phase: SkeletonPhase, reduced: boolean): number {
  const [shown, setShown] = useState(false);
  if (phase === 'idle' && shown) setShown(false);
  if (phase === 'skeleton' && !shown) setShown(true);
  return shown && !reduced ? motion.duration.base : 0;
}

function RevealContent({ fade, home, children }: { fade: number; home: boolean; children: ReactNode }) {
  const [from] = useState(fade);
  const opacity = useSharedValue(from ? 0 : 1);
  useEffect(() => {
    if (from) opacity.value = withTiming(1, { duration: from, easing: ease.outSoft });
  }, [from, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[home ? styles.home : styles.content, style]} testID={home ? 'agent-home-content' : 'conversation-content'}>
      {children}
    </Animated.View>
  );
}

type TransitionProps = { loading: boolean; home?: boolean; children: ReactNode };

export function ConversationTransition({ loading, home = false, children }: TransitionProps) {
  const phase = useSkeletonPhase(loading);
  const reduced = useReduceMotion();
  const fade = useSkeletonReveal(phase, reduced);

  if (phase === 'skeleton') {
    return (
      <Animated.View
        key="skeleton"
        exiting={fade ? FadeOut.duration(fade) : undefined}
        style={[styles.loading, home && styles.pending]}
        testID="conversation-loading"
        accessibilityLabel="Loading the conversation"
        accessibilityRole="progressbar"
        accessibilityState={{ busy: true }}
      >
        <SkeletonBlock width="60%" height={44} radius={20} />
        <SkeletonBlock width="45%" height={44} radius={20} style={styles.right} />
        <SkeletonBlock width="75%" height={68} radius={20} />
      </Animated.View>
    );
  }
  if (loading) return <View testID={home ? 'agent-home-pending' : 'conversation-loading'} style={home && styles.home} />;
  return <RevealContent fade={fade} home={home}>{children}</RevealContent>;
}

const styles = StyleSheet.create({
  home: { ...Platform.select({ web: { flexGrow: 1 }, default: { flex: 1 } }), backgroundColor: colors.bg.canvas },
  pending: {
    flexGrow: 1,
    width: '100%',
    maxWidth: agentLayout.lg.conversation.width,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: agentLayout.iphone.pageMargin,
  },
  loading: { gap: 14 },
  content: { flexGrow: 1, justifyContent: 'flex-end' },
  right: { alignSelf: 'flex-end' },
});
