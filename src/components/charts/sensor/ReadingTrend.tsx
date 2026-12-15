import { useEffect } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Crossfade, timing, useReduceMotion } from '@/components/motion';
import { colors, motion, typography } from '@/theme';

import { PLOT_HEIGHT, PLOT_WIDTH, type WeekPlot } from './week';

const IdealBand = Animated.createAnimatedComponent(Rect);
const Trace = Animated.createAnimatedComponent(Path);
const Marker = Animated.createAnimatedComponent(Circle);

type Props = {
  plot: WeekPlot;
  labels: string[];
  color: string;
  tint: string;
  index: number;
};

export function ReadingTrend({ plot, labels, color, tint, index }: Props) {
  const reduced = useReduceMotion();
  const { fontScale, width } = useWindowDimensions();
  const step = fontScale > 2 ? 6 : fontScale > 1.3 || width < 340 ? 2 : 1;
  const band = useSharedValue(reduced ? 1 : 0);
  const line = useSharedValue(reduced ? 1 : 0);
  const dot = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) {
      band.value = line.value = dot.value = 1;
      return;
    }
    const start = motion.duration.slow + motion.burstDelay(index);
    const draw = Platform.OS === 'ios' ? 400 : motion.duration.slow;
    band.value = withDelay(start, withTiming(1, timing(motion.duration.base, 'outSoft')));
    line.value = withDelay(start, withTiming(1, timing(draw)));
    dot.value = withDelay(start + draw, withTiming(1, timing(motion.duration.fast)));
  }, [band, line, dot, index, reduced]);

  const length = Math.max(1, ...plot.runs.map((run) => run.length));
  const area = useAnimatedProps(() => ({ opacity: band.value }));
  const trace = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - line.value) }));
  const marker = useAnimatedProps(() => ({ r: dot.value * 4 }));
  const key = JSON.stringify([plot.runs, plot.band, plot.marker, color]);
  return (
    <View aria-hidden style={styles.chart}>
      <Crossfade contentKey={key} enterDuration={motion.duration.fast}>
        <View style={styles.plot}>
          <Svg width="100%" height={PLOT_HEIGHT} viewBox={viewBox} preserveAspectRatio="none">
            {plot.band ? (
              <IdealBand width={PLOT_WIDTH} y={plot.band.y} height={plot.band.height} rx={6} fill={tint} animatedProps={area} />
            ) : null}
            {plot.runs.map((run, i) => run.length ? (
              <Trace
                key={i} d={run.d} fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round"
                strokeLinejoin="round" strokeDasharray={length} animatedProps={trace}
              />
            ) : (
              <Circle key={i} cx={run.start[0]} cy={run.start[1]} r={1.5} fill={color} />
            ))}
            {plot.marker ? (
              <Marker cx={plot.marker.x} cy={plot.marker.y} fill={color} stroke={colors.surface.card} strokeWidth={2} animatedProps={marker} />
            ) : null}
          </Svg>
        </View>
      </Crossfade>
      <View style={styles.axis}>
        {labels.filter((_, i) => i % step === 0).map((label) => <Text key={label} style={styles.tick}>{label}</Text>)}
      </View>
    </View>
  );
}

const viewBox = `0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}`;
const styles = StyleSheet.create({
  chart: { gap: 8 },
  plot: { height: PLOT_HEIGHT },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  tick: { ...typography.iosCaption1, color: colors.text.secondary },
});
