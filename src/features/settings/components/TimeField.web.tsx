import { createElement, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/theme';

import { parseClock } from '../agentSettings';
import type { TimeFieldProps } from './TimeField.types';

export type { TimeFieldProps } from './TimeField.types';

const inputStyle = {
  boxSizing: 'border-box',
  width: '100%',
  height: 40,
  padding: '0 10px 0 12px',
  borderRadius: 10,
  border: `1px solid ${colors.border.subtle}`,
  backgroundColor: colors.bg.canvas,
  color: colors.text.primary,
  fontFamily: typography.body.fontFamily,
  fontSize: 14,
  fontVariantNumeric: 'tabular-nums',
} as const;

export function TimeField({ label, value, onChange, disabled = false, testID }: TimeFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? value;
  const commit = (next: string) => {
    const clock = parseClock(next);
    setDraft(null);
    if (clock && clock !== value) onChange(clock);
  };
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {createElement('input', {
        type: 'time',
        step: 60,
        value: text,
        disabled,
        'aria-label': label,
        'data-testid': testID,
        style: inputStyle,
        onChange: (event: { target: { value: string } }) => setDraft(event.target.value),
        onBlur: (event: { target: { value: string } }) => commit(event.target.value),
        onKeyDown: (event: { key: string; currentTarget: { value: string } }) => {
          if (event.key === 'Enter') commit(event.currentTarget.value);
        },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6, flexGrow: 1, flexBasis: 240, maxWidth: 360 },
  label: { ...typography.label, fontSize: 12, color: colors.text.secondary },
});
