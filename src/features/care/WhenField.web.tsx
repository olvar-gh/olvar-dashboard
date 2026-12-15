import { useState } from 'react';
import { Text } from 'react-native';

import { MotionPressable } from '@/components/motion';
import { formatTime } from '@/domain/format';
import { colors, typography } from '@/theme';

import { earliestCareTime, localInput, parseLocalInput } from './model';
import type { WhenFieldProps } from './WhenField.types';

export function WhenField({ value, now, zone, disabled, onChange }: WhenFieldProps) {
  const [initial, setInitial] = useState<string>();
  const current = `Now, ${formatTime(now, zone)}`;
  if (!initial) {
    return (
      <MotionPressable
        accessibilityLabel={`When, ${current}`}
        disabled={disabled}
        style={{ minHeight: 40, justifyContent: 'center' }}
        onPress={() => setInitial(localInput(value ?? now, zone))}
      >
        <Text style={{ ...typography.iosFootnote, color: colors.text.secondary }}>{current}</Text>
      </MotionPressable>
    );
  }
  return (
    <label style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', color: colors.text.secondary, fontSize: 13 }}>
      When ({zone})
      <input
        autoFocus
        aria-label="When"
        type="datetime-local"
        disabled={disabled}
        defaultValue={initial}
        required
        min={localInput(earliestCareTime(now), zone)}
        max={localInput(now, zone)}
        onChange={event => onChange(parseLocalInput(event.target.value, zone))}
        style={{ font: 'inherit', color: colors.text.primary, padding: 8, borderRadius: 8, border: '1px solid ' + colors.border.subtle, outlineColor: colors.brand.sage }}
      />
    </label>
  );
}
