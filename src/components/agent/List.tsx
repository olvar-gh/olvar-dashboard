import { Pressable, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/icons';
import { Crossfade, haptic, useReduceMotion } from '@/components/motion';
import { colors, iosColors, motion, typography } from '@/theme';

import type { ListRowProps, ListSectionProps } from './List.types';

export type { ListAccessory, ListRowProps, ListSectionProps } from './List.types';

export const ACCESSIBILITY_TEXT_SCALE = 1.6;

export function listRowLayout(fontScale: number, labelLines: number): { labelLines: number | undefined; stackValue: boolean } {
  const large = fontScale >= ACCESSIBILITY_TEXT_SCALE;
  return { labelLines: large ? undefined : labelLines, stackValue: large };
}

export function SectionHeader({ label }: { label: string }) {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.headerText}>
        {label}
      </Text>
    </View>
  );
}

export function ListSection({ header, footer, children, style, testID }: ListSectionProps) {
  return (
    <View testID={testID} style={style}>
      {header ? <SectionHeader label={header} /> : null}
      <View style={styles.group}>{children}</View>
      {footer ? (
        <View style={styles.footer}>
          {typeof footer === 'string' ? <Text style={styles.footerText}>{footer}</Text> : footer}
        </View>
      ) : null}
    </View>
  );
}

export function ListRow({
  label,
  labelLines = 2,
  subtitle,
  value,
  icon,
  iconTint = colors.brand.sage,
  accessory = 'none',
  on = false,
  onToggle,
  checked = false,
  onPress,
  separator = false,
  disabled = false,
  destructive = false,
  trailing,
  testID,
}: ListRowProps) {
  const reduced = useReduceMotion();
  const layout = listRowLayout(useWindowDimensions().fontScale, labelLines);
  const highlight = useSharedValue(0);
  const highlightStyle = useAnimatedStyle(() => ({ opacity: highlight.value }));

  const body = (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.highlight, highlightStyle]} />
      {icon ? (
        <View aria-hidden style={[styles.icon, { backgroundColor: iconTint }]}>
          <Icon name={icon} size={17} color={colors.surface.card} />
        </View>
      ) : null}
      <View style={[styles.content, separator && styles.separator]}>
        <View style={styles.text}>
          <Text numberOfLines={layout.labelLines} style={[styles.label, destructive && styles.destructive, disabled && styles.disabledText]}>
            {label}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          {value && layout.stackValue ? <Text style={styles.valueStacked}>{value}</Text> : null}
        </View>
        {value && !layout.stackValue ? (
          <Text numberOfLines={1} style={styles.value}>
            {value}
          </Text>
        ) : null}
        {trailing}
        {accessory === 'chevron' ? <Icon name="chevron-right" size={14} color={iosColors.labelTertiary} /> : null}
        {accessory === 'check' ? (
          <Crossfade contentKey={checked ? 'on' : 'off'} enterDuration={motion.duration.fast}>
            <View style={styles.checkSlot}>{checked ? <Icon name="check" size={17} color={colors.brand.olive} /> : null}</View>
          </Crossfade>
        ) : null}
        {accessory === 'toggle' ? (
          <Switch
            accessibilityLabel={label}
            value={on}
            onValueChange={onToggle}
            disabled={disabled}
            trackColor={{ true: iosColors.accentGreen, false: iosColors.fillTertiary }}
          />
        ) : null}
      </View>
    </>
  );

  if (onPress && accessory !== 'toggle') {
    return (
      <Pressable
        accessibilityRole={accessory === 'check' ? 'radio' : 'button'}
        accessibilityLabel={value ? `${label}, ${value}` : label}
        accessibilityState={{ disabled, checked: accessory === 'check' ? checked : undefined }}
        disabled={disabled}
        onPress={() => {
          if (accessory === 'check') haptic('selection');
          onPress();
        }}
        onPressIn={() => {
          highlight.set(1);
        }}
        onPressOut={() => {
          highlight.set(withTiming(0, { duration: reduced ? motion.reducedMotion.fade : motion.duration.moderate }));
        }}
        testID={testID}
        style={styles.row}
      >
        {body}
      </Pressable>
    );
  }
  return (
    <View testID={testID} style={styles.row}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingLeft: 16, paddingTop: 14, paddingBottom: 2 },
  headerText: { ...typography.iosFootnoteEmphasized, color: iosColors.labelSecondary },
  footer: { paddingHorizontal: 16, paddingTop: 2 },
  footerText: { ...typography.iosFootnote, color: iosColors.labelSecondary },
  group: { marginTop: 6, marginBottom: 6, backgroundColor: iosColors.groupedBackgroundSecondary, borderRadius: 26, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  highlight: { backgroundColor: iosColors.fillTertiary },
  icon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, minHeight: 46 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: iosColors.separatorNonOpaque },
  text: { flex: 1, minWidth: 0, gap: 1 },
  label: { ...typography.iosBody, color: iosColors.labelPrimary },
  destructive: { color: colors.status.alert },
  disabledText: { color: iosColors.labelTertiary },
  subtitle: { ...typography.iosFootnote, color: iosColors.labelSecondary },
  value: { ...typography.iosBody, color: iosColors.labelSecondary, flexShrink: 1 },
  valueStacked: { ...typography.iosBody, color: iosColors.labelSecondary },
  checkSlot: { width: 20, alignItems: 'center' },
});
