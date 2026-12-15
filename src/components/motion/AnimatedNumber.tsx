import { Platform, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, Keyframe, LayoutAnimationConfig, withDelay, withSpring, withTiming, type EntryExitAnimationFunction } from 'react-native-reanimated';

import { motion } from '@/theme';

import { ease, iosFade, springConfig } from './config';
import { useReduceMotion } from './ReducedMotion';

export type AnimatedNumberProps = {
  value: number;
  prefix?: string;
  suffix?: string;
  style?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
};

export function digitCells(value: number): { key: string; char: string }[] {
  const chars = String(Math.round(value)).split('');
  return chars.map((char, i) => ({ key: `${chars.length - 1 - i}:${char}`, char }));
}

const digitExit = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }] },
  100: { opacity: 0, transform: [{ translateY: -motion.distance.rise }], easing: ease.outSoft },
}).duration(motion.duration.fast);

const digitEnterWeb = FadeInDown.duration(motion.duration.base).delay(50).easing(ease.out);

const digitSpring = springConfig('bouncy');

export const digitEnterIos: EntryExitAnimationFunction = () => {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ translateY: motion.distance.rise }] },
    animations: {
      opacity: withDelay(50, withTiming(1, iosFade)),
      transform: [{ translateY: withDelay(50, withSpring(0, digitSpring)) }],
    },
  };
};

export function AnimatedNumber({ value, prefix = '', suffix = '', style, containerStyle, accessibilityLabel, testID }: AnimatedNumberProps) {
  const reduced = useReduceMotion();
  const text = [style, styles.tabular];
  const cells = digitCells(value);
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? `${prefix}${Math.round(value)}${suffix}`}
      style={[styles.row, containerStyle]}
    >
      {prefix ? <Text style={text}>{prefix}</Text> : null}
      <LayoutAnimationConfig skipEntering>
        <View style={styles.row}>
          {cells.map((cell) => (
            <Animated.View
              key={cell.key}
              entering={reduced ? undefined : Platform.OS === 'web' ? digitEnterWeb : digitEnterIos}
              exiting={reduced ? undefined : digitExit}
            >
              <Text style={text}>{cell.char}</Text>
            </Animated.View>
          ))}
        </View>
      </LayoutAnimationConfig>
      {suffix ? <Text style={text}>{suffix}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', overflow: 'hidden' },
  tabular: { fontVariant: ['tabular-nums'] },
});
