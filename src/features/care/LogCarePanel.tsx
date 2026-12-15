import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { CareQuickAction, PrimaryButton } from '@/components/agent';
import { CheckmarkDraw, Crossfade, haptic } from '@/components/motion';
import { DataError, useDataSource, useLogCare, useNow, type CareKind } from '@/data';
import { careEventLabel, formatCareKinds } from '@/domain/care';
import { PanelLayout, useAgentPlant, type PanelProps } from '@/features/shell';
import { colors, motion, radius, typography } from '@/theme';

import { actions, logLabel, timeError, toggleKind } from './model';
import { WhenField } from './WhenField';

export function LogCarePanel({ onClose, presentation }: PanelProps) {
  const { name, plant } = useAgentPlant();
  return (
    <PanelLayout
      title="Log care"
      subtitle={`What did you do for ${name}? Pick all that apply.`}
      onClose={onClose}
      presentation={presentation}
      testID="log-care-panel"
    >
      {plant ? <CareForm zone={plant.timezone} compact={presentation === 'popover'} onClose={onClose} /> : null}
    </PanelLayout>
  );
}

function CareForm({ zone, compact, onClose }: { zone: string; compact: boolean; onClose: () => void }) {
  const now = useNow(30_000);
  const { fixedNow } = useDataSource();
  const log = useLogCare();
  const [selection, setSelection] = useState<CareKind[]>([]);
  const [when, setWhen] = useState<Date>();
  const [note, setNote] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const submitting = useRef(false);
  const close = useEffectEvent(onClose);
  const locked = log.isPending || log.isSuccess;
  const error = invalid ?? timeError(when, now);
  const offline = log.error instanceof DataError && log.error.code === 'offline';

  useEffect(() => {
    if (!log.isSuccess) return;
    const timer = setTimeout(() => close(), motion.duration.base + motion.duration.moderate + motion.duration.fast);
    return () => clearTimeout(timer);
  }, [log.isSuccess]);

  function edit() {
    if (log.isError) log.reset();
    setInvalid(undefined);
  }

  function submit() {
    if (submitting.current || !selection.length) return;
    const problem = timeError(when, fixedNow ?? new Date());
    if (problem) {
      setInvalid(problem);
      return;
    }
    submitting.current = true;
    const request = log.isError ? log.variables : {
      kinds: selection,
      source: 'quick_action' as const,
      occurred_at: when?.toISOString(),
      note: note.trim() || undefined,
    };
    log.mutate(request, {
      onSuccess: () => haptic('success'),
      onError: () => {
        submitting.current = false;
        if (log.isError) haptic('error');
      },
    });
  }

  const confirmation = (
    <Crossfade contentKey={log.status}>
      {locked ? (
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.receipt}>
          {log.isSuccess ? <CheckmarkDraw size={30} /> : null}
          <Text style={styles.result}>
            {log.isSuccess ? 'Logged' : 'Saving'}, {careEventLabel(selection, log.data?.events[0]?.occurred_at ?? when ?? now, zone)}
          </Text>
        </View>
      ) : (
        <PrimaryButton
          testID="log-care-submit"
          label={log.isError ? 'Try again' : logLabel(selection)}
          disabled={!selection.length || !!error}
          size={compact ? 'compact' : 'regular'}
          style={compact && styles.compact}
          onPress={submit}
        />
      )}
    </Crossfade>
  );

  return (
    <View style={styles.form}>
      <View style={styles.actions}>
        {actions.map(kind => (
          <CareQuickAction
            key={kind}
            kind={kind}
            label={formatCareKinds([kind])}
            selected={selection.includes(kind)}
            disabled={locked}
            onToggle={() => {
              edit();
              setSelection(current => toggleKind(current, kind));
            }}
          />
        ))}
      </View>
      <View style={compact ? styles.footer : styles.fields}>
        <WhenField
          value={when}
          now={now}
          zone={zone}
          disabled={locked}
          onChange={value => {
            edit();
            setWhen(value);
          }}
        />
        <TextInput
          accessibilityLabel="Note"
          editable={!locked}
          placeholder="Add a note"
          placeholderTextColor={colors.text.secondary}
          maxLength={200}
          value={note}
          onChangeText={text => {
            edit();
            setNote(text);
          }}
          style={[styles.note, compact && styles.smallNote]}
        />
        {compact ? confirmation : null}
      </View>
      {error || log.isError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error ?? (offline ? 'You’re offline. Reconnect and try again.' : 'Couldn’t save your care. Please try again.')}
        </Text>
      ) : null}
      {!compact ? confirmation : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fields: { gap: 6 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  note: {
    ...typography.iosSubheadline, minHeight: 44, paddingHorizontal: 16,
    borderRadius: radius.card, color: colors.text.primary, backgroundColor: colors.surface.card,
  },
  smallNote: { ...typography.iosFootnote, flexGrow: 1, flexBasis: 96, minWidth: 96, minHeight: 40, paddingHorizontal: 8 },
  compact: { minHeight: 40, borderRadius: radius.buttonLarge, paddingHorizontal: 12 },
  error: { ...typography.iosFootnote, color: colors.status.alert },
  receipt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44 },
  result: { ...typography.iosSubheadlineEmphasized, color: colors.brand.olive, flexShrink: 1 },
});
