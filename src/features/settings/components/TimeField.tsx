import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';

import { colors } from '@/theme';

import { clockToInstant, instantToClock } from '../agentSettings';
import type { TimeFieldProps } from './TimeField.types';

export type { TimeFieldProps } from './TimeField.types';

export function TimeField({ label, value, timeZone, onChange, disabled = false, testID }: TimeFieldProps) {
  const [reference] = useState(() => new Date());
  return (
    <DateTimePicker
      mode="time"
      display="compact"
      locale="en_GB"
      value={clockToInstant(value, timeZone, reference)}
      timeZoneName={timeZone}
      accentColor={colors.brand.olive}
      disabled={disabled}
      accessibilityLabel={`${label}, ${value}`}
      testID={testID}
      onValueChange={(_event, picked) => {
        const clock = instantToClock(picked, timeZone);
        if (clock !== value) onChange(clock);
      }}
    />
  );
}
