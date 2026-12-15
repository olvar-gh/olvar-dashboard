import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type SemanticIconName } from '@/components/icons';
import { MotionPressable } from '@/components/motion';
import { colors, typography } from '@/theme';

import { careIcon, IconBadge, type CareKind } from './shared';

export type WeekDayState = 'cared' | 'due' | 'needs_care' | 'none';

export type WeekDay = {
  label: string;
  state: WeekDayState;
  today?: boolean;
  accessibilityLabel?: string;
};

const DAY_WORDS: Record<WeekDayState, string> = {
  cared: 'cared for',
  due: 'care expected',
  needs_care: 'needed care',
  none: 'nothing logged',
};

export type WeekStripProps = { days: WeekDay[]; style?: StyleProp<ViewStyle>; testID?: string };

export function WeekStrip({ days, style, testID }: WeekStripProps) {
  return (
    <View testID={testID} accessibilityRole="list" style={[styles.week, style]}>
      {days.map((day, i) => (
        <View
          key={`${i}-${day.label}`}
          accessible
          accessibilityLabel={day.accessibilityLabel ?? `${day.today ? 'Today' : day.label}, ${DAY_WORDS[day.state]}`}
          style={styles.day}
        >
          <View testID={`week-dot-${day.state}`} style={[styles.dot, dotStyles[day.state]]}>
            {day.state === 'cared' ? <Icon name="check" size={18} color={colors.surface.card} /> : null}
            {day.state === 'needs_care' ? <Icon name="alert" size={16} color={colors.status.warn} /> : null}
          </View>
          <Text numberOfLines={1} style={[styles.dayLabel, day.today && styles.today]}>
            {day.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export type CareListRowProps = {
  kind?: CareKind;
  icon?: SemanticIconName;
  caption?: string;
  title: string;
  subtitle?: string;
  trailing?: string;
  tint?: string;
  onPress?: () => void;
  separator?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function CareListRow({ kind, icon, caption, title, subtitle, trailing, tint, onPress, separator = false, children, style, testID }: CareListRowProps) {
  const glyph = icon ?? (kind ? careIcon[kind] : 'leaf');
  const spoken = [caption, title, subtitle, trailing].filter(Boolean).join(', ');
  const body = (
    <>
      <IconBadge icon={glyph} size={32} glyph={16} tint={tint} color={colors.brand.olive} />
      <View style={styles.text}>
        {caption ? <Text style={styles.caption}>{caption}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.caption}>{subtitle}</Text> : null}
        {children}
      </View>
      {trailing ? <Text style={styles.trailing}>{trailing}</Text> : null}
    </>
  );
  const rowStyle = [styles.row, separator && styles.separator, style];
  if (onPress) {
    return (
      <MotionPressable accessibilityLabel={spoken} onPress={onPress} pressScale={false} testID={testID} style={({ hovered, pressed }) => [rowStyle, (hovered || pressed) && styles.active]}>
        {body}
      </MotionPressable>
    );
  }
  return (
    <View testID={testID} accessible accessibilityRole="text" accessibilityLabel={spoken} style={rowStyle}>
      {body}
    </View>
  );
}

const dotStyles = StyleSheet.create({
  cared: { backgroundColor: colors.brand.sage },
  due: { backgroundColor: colors.surface.card, borderWidth: 2, borderColor: colors.brand.sage },
  needs_care: { backgroundColor: colors.surface.card, borderWidth: 2, borderColor: colors.status.warn },
  none: { backgroundColor: colors.bg.sidebar },
});

const styles = StyleSheet.create({
  week: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  day: { alignItems: 'center', gap: 4, minWidth: 36 },
  dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dayLabel: { ...typography.iosCaption1, color: colors.text.secondary, textAlign: 'center' },
  today: { color: colors.text.primary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border.subtle },
  active: { backgroundColor: colors.brand.sageTint },
  text: { flex: 1, minWidth: 0 },
  caption: { ...typography.iosFootnote, color: colors.text.secondary },
  title: { ...typography.iosSubheadlineEmphasized, color: colors.text.primary },
  trailing: { ...typography.iosFootnote, color: colors.text.secondary },
});
