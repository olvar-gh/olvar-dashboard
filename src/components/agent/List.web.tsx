import { StyleSheet, Switch, Text, View } from 'react-native';

import { Icon } from '@/components/icons';
import { MotionPressable } from '@/components/motion';
import { agentRadius, colors, typography } from '@/theme';

import type { ListRowProps, ListSectionProps } from './List.types';

export type { ListAccessory, ListRowProps, ListSectionProps } from './List.types';

export function SectionHeader({ label }: { label: string }) {
  return (
    <Text accessibilityRole="header" style={styles.headerText}>
      {label}
    </Text>
  );
}

export function ListSection({ header, footer, children, style, testID }: ListSectionProps) {
  return (
    <View testID={testID} style={[styles.section, style]}>
      {header ? <SectionHeader label={header} /> : null}
      <View style={styles.card}>{children}</View>
      {footer ? typeof footer === 'string' ? <Text style={styles.footerText}>{footer}</Text> : footer : null}
    </View>
  );
}

const ACTIVE = '#e6eadf';

export function ListRow({
  label,
  labelLines = 2,
  subtitle,
  value,
  icon,
  iconTint = colors.brand.sageTint,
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
  const body = (
    <>
      {icon ? (
        <View aria-hidden style={[styles.icon, { backgroundColor: iconTint }]}>
          <Icon name={icon} size={18} color={colors.brand.olive} />
        </View>
      ) : null}
      <View style={styles.text}>
        <Text numberOfLines={labelLines} style={[styles.label, destructive && styles.destructive, disabled && styles.disabledText]}>
          {label}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {value ? (
        <Text numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      ) : null}
      {trailing}
      {accessory === 'chevron' ? <Icon name="chevron-right" size={14} color={colors.text.tertiary} /> : null}
      {accessory === 'check' ? <View style={styles.checkSlot}>{checked ? <Icon name="check" size={17} color={colors.brand.olive} /> : null}</View> : null}
      {accessory === 'toggle' ? (
        <Switch
          accessibilityLabel={label}
          value={on}
          onValueChange={onToggle}
          disabled={disabled}
          trackColor={{ true: colors.brand.sage, false: colors.border.subtle }}
          thumbColor={colors.surface.card}
          {...({ activeThumbColor: colors.surface.card } as object)}
        />
      ) : null}
    </>
  );

  if (onPress && accessory !== 'toggle') {
    return (
      <MotionPressable
        accessibilityRole={accessory === 'check' ? 'radio' : 'button'}
        accessibilityLabel={value ? `${label}, ${value}` : label}
        accessibilityState={{ disabled, checked: accessory === 'check' ? checked : undefined }}
        disabled={disabled}
        onPress={onPress}
        pressScale={false}
        testID={testID}
        style={({ hovered, pressed }) => [
          styles.row,
          separator && styles.separator,
          hovered && !disabled && styles.hovered,
          pressed && !disabled && styles.pressed,
        ]}
      >
        {body}
      </MotionPressable>
    );
  }
  return (
    <View testID={testID} style={[styles.row, separator && styles.separator]}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  headerText: { ...typography.iosSubheadlineEmphasized, color: colors.text.primary },
  card: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: agentRadius.card,
    overflow: 'hidden',
  },
  footerText: { ...typography.iosFootnote, color: colors.text.secondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 20, paddingVertical: 12 },
  separator: { borderTopWidth: 1, borderTopColor: colors.border.subtle },
  hovered: { backgroundColor: colors.brand.sageTint },
  pressed: { backgroundColor: ACTIVE },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 2 },
  label: { ...typography.iosSubheadline, color: colors.text.primary },
  destructive: { color: colors.status.alert },
  disabledText: { color: colors.text.tertiary },
  subtitle: { ...typography.iosFootnote, color: colors.text.secondary },
  value: { ...typography.iosSubheadline, color: colors.text.secondary, flexShrink: 1 },
  checkSlot: { width: 20, alignItems: 'center' },
});
