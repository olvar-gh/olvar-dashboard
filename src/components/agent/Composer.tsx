import { forwardRef, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/icons';
import { ease, MotionPressable, springConfig, useReduceMotion } from '@/components/motion';
import { colors, motion, typography } from '@/theme';

import { defaultDevice, floatingShadow, type Device } from './shared';

export type ComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onPressPlus?: () => void;
  sending?: boolean;
  disabled?: boolean;
  ready?: boolean;
  maxLength?: number;
  placeholder: string;
  device?: Device;
  inputProps?: Omit<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'editable' | 'style'>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function canSend(value: string, { sending = false, disabled = false, maxLength = Infinity } = {}): boolean {
  const length = value.trim().length;
  return !disabled && !sending && length > 0 && length <= maxLength;
}

export const Composer = forwardRef<ComponentRef<typeof TextInput>, ComposerProps>(function Composer(
  {
    value, onChangeText, onSend, onPressPlus, sending = false, disabled = false, ready = true, maxLength, placeholder, device = defaultDevice,
    inputProps, style, testID,
  },
  ref,
) {
  const reduced = useReduceMotion();
  const hasText = value.trim().length > 0;
  const enabled = canSend(value, { sending, disabled: disabled || !ready, maxLength });
  const lit = sending || (hasText && ready);
  const phone = device === 'phone';

  const opacity = useSharedValue(lit ? 1 : 0.4);
  const pop = useSharedValue(1);
  const arrow = useSharedValue(sending ? 1 : 0);
  const spinner = useSharedValue(sending ? 1 : 0);
  const hadText = useRef(hasText);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const fast = { duration: motion.duration.fast, easing: ease.outSoft };
    opacity.value = withTiming(lit ? 1 : 0.4, fast);
    if (hasText && !hadText.current && !reduced) {
      pop.value = withSequence(
        withTiming(0.9, { duration: 0 }),
        Platform.OS === 'web' ? withTiming(1, { duration: motion.duration.fast, easing: ease.out }) : withSpring(1, springConfig('snappy')),
      );
    }
    hadText.current = hasText;
  }, [hasText, lit, reduced, opacity, pop]);

  useEffect(() => {
    const fast = { duration: motion.duration.fast, easing: ease.outSoft };
    arrow.value = withTiming(sending ? 1 : 0, fast);
    spinner.value = sending ? withDelay(motion.delay.innerContent, withTiming(1, fast)) : withTiming(0, fast);
  }, [sending, arrow, spinner]);

  const buttonStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: pop.value }] }));
  const arrowStyle = useAnimatedStyle(() => ({
    opacity: 1 - arrow.value,
    transform: [{ translateY: reduced ? 0 : -motion.distance.riseSmall * arrow.value }],
  }));
  const spinnerStyle = useAnimatedStyle(() => ({ opacity: spinner.value }));

  return (
    <View testID={testID} style={[styles.bar, focused && Platform.OS === 'web' && styles.barFocused, disabled && styles.barDisabled, style]}>
      {onPressPlus ? (
        <MotionPressable
          accessibilityLabel="Log care"
          onPress={onPressPlus}
          disabled={disabled}
          pressScale="control"
          testID={testID && `${testID}-plus`}
          style={({ hovered }) => [styles.round, styles.plus, hovered && styles.plusHover]}
        >
          <Icon name="plus" size={28} color={colors.text.primary} />
        </MotionPressable>
      ) : null}
      <TextInput
        ref={ref}
        {...inputProps}
        onFocus={(e) => {
          setFocused(true);
          inputProps?.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          inputProps?.onBlur?.(e);
        }}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.secondary}
        editable={!disabled}
        multiline
        {...(Platform.OS === 'web' ? { rows: 1 } : {})}
        accessibilityLabel={placeholder}
        testID={testID && `${testID}-input`}
        style={[styles.input, phone ? styles.inputPhone : styles.inputDesktop, Platform.OS === 'web' && styles.inputWeb]}
      />
      <Animated.View style={buttonStyle}>
        <MotionPressable
          accessibilityLabel={sending ? 'Sending' : 'Send'}
          accessibilityState={{ disabled: !enabled, busy: sending }}
          disabled={!enabled}
          onPress={onSend}
          haptic="impactLight"
          pressScale="control"
          testID={testID && `${testID}-send`}
          style={({ hovered }) => [styles.round, styles.send, hovered && enabled && styles.sendHover]}
        >
          <Animated.View style={arrowStyle}>
            <Icon name="send" size={18} color={colors.surface.card} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, spinnerStyle]}>
            {sending ? <ActivityIndicator size="small" color={colors.surface.card} /> : null}
          </Animated.View>
        </MotionPressable>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    minHeight: 56,
    padding: 6,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    boxShadow: floatingShadow,
  },
  barFocused: { borderColor: colors.brand.sage },
  barDisabled: { opacity: 0.6 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  plus: { backgroundColor: colors.brand.sageTint },
  plusHover: { backgroundColor: '#e6eadf' },
  send: { backgroundColor: colors.brand.olive },
  sendHover: { backgroundColor: '#4f5945' },
  center: { alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, maxHeight: 132, color: colors.text.primary, paddingVertical: 11 },
  inputPhone: { ...typography.iosBody },
  inputDesktop: { ...typography.iosSubheadline, paddingVertical: 12 },
  inputWeb: { outlineWidth: 0 } as ViewStyle,
});
