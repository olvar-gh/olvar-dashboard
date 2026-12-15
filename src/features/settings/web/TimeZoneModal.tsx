import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { Icon } from '@/components/icons';
import { Field, Modal } from '@/components/ui';
import { colors, typography } from '@/theme';

import { filterZones, timeZoneLabel, timeZones } from '../model';

export function TimeZoneModal({ visible, value, onDismiss, onPick }: { visible: boolean; value: string; onDismiss: () => void; onPick: (zone: string) => void }) {
  const [query, setQuery] = useState('');
  const zones = useMemo(() => timeZones(value), [value]);
  const shown = filterZones(zones, query);
  return (
    <Modal visible={visible} onDismiss={onDismiss} title="Time zone" subtitle="Where your plant lives." cancel={{ label: 'Cancel', onPress: onDismiss }} testID="timezone-modal">
      <Field label="Search" value={query} onChangeText={setQuery} placeholder="e.g. Seoul" autoFocus testID="timezone-search" />
      <ScrollView style={styles.zoneList}>
        {shown.map((z) => (
          <Pressable
            key={z}
            accessibilityRole="button"
            accessibilityState={{ selected: z === value }}
            onPress={() => onPick(z)}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.zone, (pressed || hovered) && styles.zoneHover]}
          >
            <Text style={styles.zoneText}>{timeZoneLabel(z)}</Text>
            {z === value ? <Icon name="check" size={16} color={colors.brand.olive} /> : null}
          </Pressable>
        ))}
        {shown.length === 0 ? <Text style={styles.zoneEmpty}>No time zone matches “{query}”.</Text> : null}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  zoneList: { maxHeight: 320, borderWidth: 1, borderColor: colors.border.subtle, borderRadius: 10 },
  zone: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 9 },
  zoneHover: { backgroundColor: colors.bg.canvas },
  zoneText: { ...typography.pageSubtitle, color: colors.text.primary },
  zoneEmpty: { ...typography.body, color: colors.text.tertiary, padding: 12 },
});
