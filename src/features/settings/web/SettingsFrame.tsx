import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icons';
import { PageScroll, useAccountButton } from '@/components/shell';
import { NavLink } from '@/components/shell/NavLink';
import { PageHeader } from '@/components/ui';
import { usePlant } from '@/data';
import { BackToPlantButton } from '@/features/shell';
import { colors, typography, useBreakpoint } from '@/theme';

import { useDraftScope } from '../drafts';
import { settingsSubtitle } from '../model';

export type SettingsSection = 'plant' | 'care' | 'check-ins' | 'devices' | 'notifications' | 'account';

export const SETTINGS_NAV: readonly { key: SettingsSection; label: string; icon: IconName; href: Href }[] = [
  { key: 'plant', label: 'Plant profile', icon: 'leaf', href: '/settings' },
  { key: 'care', label: 'Care targets', icon: 'target', href: '/settings/care-targets' },
  { key: 'check-ins', label: 'Check-ins', icon: 'chat', href: '/settings/check-ins' },
  { key: 'devices', label: 'Devices & calibration', icon: 'cpu', href: '/settings/devices' },
  { key: 'notifications', label: 'Notifications', icon: 'bell', href: '/settings/notifications' },
  { key: 'account', label: 'Account', icon: 'person', href: '/settings/account' },
];

export function SettingsFrame({ active, children }: { active: SettingsSection; children: ReactNode }) {
  useDraftScope();
  const bp = useBreakpoint();
  const account = useAccountButton();
  const plant = usePlant().data;
  const s = bp.screens.settings;
  const stacked = bp.tier === 'compact';
  return (
    <PageScroll testID={`settings-${active}`}>
      <PageHeader title="Settings" subtitle={plant ? settingsSubtitle(plant) : undefined} actions={<BackToPlantButton />} {...account} />
      <View style={[styles.body, stacked ? styles.stacked : { gap: s.columnGap }]}>
        <View accessibilityRole="navigation" style={stacked ? styles.navRow : [styles.nav, { width: s.navWidth }]}>
          {SETTINGS_NAV.map((item) => {
            const selected = item.key === active;
            return (
              <NavLink
                key={item.key}
                href={item.href}
                label={item.label}
                selected={selected}
                testID={`settings-nav-${item.key}`}
                style={[styles.item, selected && styles.itemActive]}
                hoverStyle={styles.itemHover}
              >
                <Icon name={item.icon} size={17} color={selected ? colors.text.primary : colors.text.secondary} />
                <Text numberOfLines={1} style={[styles.label, selected && styles.labelActive]}>
                  {item.label}
                </Text>
              </NavLink>
            );
          })}
        </View>
        <View style={[styles.pane, { gap: s.sectionGap }, s.paneMaxWidth !== null && { maxWidth: s.paneMaxWidth }]}>{children}</View>
      </View>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  body: { flexDirection: 'row', alignItems: 'flex-start' },
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: 16 },
  nav: { gap: 2 },
  navRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemActive: { backgroundColor: colors.surface.card, borderColor: colors.border.subtle },
  itemHover: { backgroundColor: colors.bg.sidebar },
  label: { ...typography.label, fontSize: 14, color: colors.text.secondary },
  labelActive: { ...typography.sensorTitle, color: colors.text.primary },
  pane: { flex: 1, minWidth: 0 },
});
