import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, motion } from '@/theme';

import { ease } from './config';
import { useReduceMotion } from './ReducedMotion';

export type SkeletonBlockProps = {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function SkeletonBlock({ width = '100%', height = 14, radius = 8, style, testID }: SkeletonBlockProps) {
  const reduced = useReduceMotion();
  const [w, setW] = useState(0);
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduced || w === 0) {
      cancelAnimation(t);
      return;
    }
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: motion.loop.shimmer, easing: ease.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [reduced, w, t]);

  const band = useAnimatedStyle(() => ({ transform: [{ translateX: -w + t.value * 2 * w }] }));
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View
      testID={testID}
      aria-hidden
      onLayout={onLayout}
      style={[styles.block, { width, height, borderRadius: radius }, reduced && styles.still, style]}
    >
      {reduced || w === 0 ? null : <Animated.View style={[StyleSheet.absoluteFill, styles.band, { width: w }, band]} />}
    </View>
  );
}

export type SkeletonPhase = 'idle' | 'skeleton' | 'content';

export function useSkeletonPhase(loading: boolean): SkeletonPhase {
  const [phase, setPhase] = useState<SkeletonPhase>(loading ? 'idle' : 'content');
  const shownAt = useRef<number | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (loading) {
      if (shownAt.current === null) {
        setPhase('idle');
        timer = setTimeout(() => {
          shownAt.current = Date.now();
          setPhase('skeleton');
        }, motion.delay.skeletonShow);
      }
    } else if (shownAt.current !== null) {
      const left = motion.delay.skeletonMin - (Date.now() - shownAt.current);
      timer = setTimeout(
        () => {
          shownAt.current = null;
          setPhase('content');
        },
        Math.max(0, left),
      );
    } else {
      setPhase('content');
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [loading]);

  return phase;
}

export type SkeletonSwitchProps = {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function SkeletonSwitch({ loading, skeleton, children, style }: SkeletonSwitchProps) {
  const phase = useSkeletonPhase(loading);
  const reduced = useReduceMotion();
  const [readyOnMount] = useState(!loading);
  const fade = reduced ? motion.reducedMotion.fade : motion.duration.base;
  return (
    <View style={style}>
      {phase === 'skeleton' ? (
        <Animated.View
          key="skeleton"
          exiting={FadeOut.duration(fade)}
          accessibilityRole="progressbar"
          accessibilityLabel="Loading"
          accessibilityState={{ busy: true }}
        >
          {skeleton}
        </Animated.View>
      ) : null}
      <LayoutAnimationConfig skipEntering={readyOnMount}>
        {phase === 'content' ? (
          <Animated.View key="content" entering={FadeIn.duration(fade)}>
            {children}
          </Animated.View>
        ) : null}
      </LayoutAnimationConfig>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.border.subtle, overflow: 'hidden' },
  still: { opacity: motion.reducedMotion.staticOpacity },
  band: { backgroundColor: 'rgba(255, 255, 255, 0.45)' },
});
