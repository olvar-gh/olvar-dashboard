import { forwardRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { motion } from '@/theme';

import { springConfig, timing } from './config';
import { focusRingStyle, noOutlineStyle, webHoverTransition } from './focusRing';
import { isFocusVisible } from './focusVisible';
import { haptic as playHaptic, type HapticKind } from './haptics';
import { useReduceMotion } from './ReducedMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type InteractionState = {
  pressed: boolean;
  hovered: boolean;
  focusVisible: boolean;
};

export type MotionPressableProps = Omit<PressableProps, 'style' | 'children'> & {
  pressScale?: 'card' | 'control' | false;
  style?: StyleProp<ViewStyle> | ((state: InteractionState) => StyleProp<ViewStyle>);
  children?: ReactNode | ((state: InteractionState) => ReactNode);
  haptic?: HapticKind;
  focusRing?: boolean;
  hoverLift?: boolean;
};

export const MotionPressable = forwardRef<ComponentRef<typeof Pressable>, MotionPressableProps>(function MotionPressable(
  { pressScale = 'control', style, children, haptic, focusRing = true, hoverLift = false, onPressIn, onPressOut, onHoverIn, onHoverOut, onFocus, onBlur, onPress, ...rest },
  ref,
) {
  const reduced = useReduceMotion();
  const [state, setState] = useState<InteractionState>({ pressed: false, hovered: false, focusVisible: false });
  const scale = useSharedValue(1);
  const lift = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }, { scale: scale.value }] }));

  const target = pressScale === 'card' ? motion.scale.pressCard : pressScale === 'control' ? motion.scale.pressControl : 1;
  const animateTo = (value: number) => {
    if (reduced || pressScale === false) return;
    scale.value = Platform.OS === 'web' ? withTiming(value, timing(motion.duration.fast, 'outSoft')) : withSpring(value, springConfig('press'));
  };
  const update = (patch: Partial<InteractionState>) => setState((s) => ({ ...s, ...patch }));

  const resolvedStyle = typeof style === 'function' ? style(state) : style;
  return (
    <AnimatedPressable
      ref={ref}
      accessibilityRole="button"
      {...rest}
      onPress={(e: GestureResponderEvent) => {
        if (haptic) playHaptic(haptic);
        onPress?.(e);
      }}
      onPressIn={(e) => {
        update({ pressed: true });
        animateTo(target);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        update({ pressed: false });
        animateTo(1);
        onPressOut?.(e);
      }}
      onHoverIn={(e) => {
        update({ hovered: true });
        if (hoverLift && !reduced) lift.value = withTiming(-1, timing(motion.duration.fast, 'outSoft'));
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        update({ hovered: false });
        if (hoverLift) lift.value = withTiming(0, timing(motion.duration.fast, 'outSoft'));
        onHoverOut?.(e);
      }}
      onFocus={(e) => {
        update({ focusVisible: isFocusVisible() });
        onFocus?.(e);
      }}
      onBlur={(e) => {
        update({ focusVisible: false });
        onBlur?.(e);
      }}
      style={[
        webHoverTransition,
        resolvedStyle,
        focusRing && state.focusVisible ? focusRingStyle : noOutlineStyle,
        animatedStyle,
      ]}
    >
      {typeof children === 'function' ? children(state) : children}
    </AnimatedPressable>
  );
});
