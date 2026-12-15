import { lazy, Suspense, useState } from 'react';

import { ListRow, ListSection, PlainButton } from '@/components/agent';
import { formatShortDate, formatTime } from '@/domain/format';

import { earliestCareTime } from './model';
import type { WhenFieldProps } from './WhenField.types';

const DateTimePicker = lazy(() => import('@react-native-community/datetimepicker'));

export function WhenField({ value, now, zone, disabled, onChange }: WhenFieldProps) {
  const [expanded, setExpanded] = useState(false);
  const date = value ?? now;
  return (
    <ListSection footer={expanded ? zone : undefined}>
      <ListRow
        label="When"
        icon="clock"
        value={`${value ? formatShortDate(date, zone) : 'Now'}, ${formatTime(date, zone)}`}
        accessory="chevron"
        disabled={disabled}
        onPress={() => setExpanded(!expanded)}
      />
      {expanded ? (
        <Suspense fallback={null}>
          <DateTimePicker
            mode="datetime"
            display="inline"
            value={date}
            minimumDate={earliestCareTime(now)}
            maximumDate={now}
            timeZoneName={zone}
            disabled={disabled}
            accessibilityLabel="When"
            onValueChange={(_, selected) => onChange(selected)}
          />
          <PlainButton label="Use current time" variant="text" disabled={disabled} onPress={() => {
            onChange();
            setExpanded(false);
          }} />
        </Suspense>
      ) : null}
    </ListSection>
  );
}
