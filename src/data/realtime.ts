import { focusManager, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';

import { STATUS_POLL_MS, statusRefetchDelayMs } from '@/domain/status-freshness';
import { localDate, localDayBounds } from '@/domain/time';
import { parseChatMessage } from './agent-schema';
import { useDataSource } from './context';
import { isDayQuery, keys } from './keys';
import { invalidateSoilDerived } from './queries/calibration';
import { invalidateCare } from './queries/care';
import { addChatMessage } from './queries/chat';
import { useDevice } from './queries/device';
import { usePlant } from './queries/plant';
import { usePlantStatus } from './queries/status';
import type { Device, OfflinePeriodRow } from './types';

export const SIGNAL_COALESCE_MS = 500;
export const ROLLOVER_SLACK_MS = 30_000;

export function useLiveUpdates(): void {
  const source = useDataSource();
  const qc = useQueryClient();
  const plant = usePlant().data;
  const { data: device, isPending: detectingDevice } = useDevice();
  const status = usePlantStatus();
  const plantId = plant?.id;
  const deviceId = device?.id;
  const timeZone = plant?.timezone;

  const lastDayRef = useRef<string | null>(null);
  useEffect(() => {
    if (timeZone) lastDayRef.current = localDate(timeZone, source.fixedNow ?? new Date());
  }, [timeZone, source.fixedNow]);
  const refreshLive = useCallback(() => {
    if (!plantId) return;
    void qc.invalidateQueries({ queryKey: keys.mood(plantId) });
    void qc.invalidateQueries({ queryKey: keys.careOverview(plantId) });
    if (!deviceId || !timeZone) return;
    const today = localDate(timeZone, source.fixedNow ?? new Date());
    const previous = lastDayRef.current;
    lastDayRef.current = today;
    void qc.invalidateQueries({ queryKey: keys.status(plantId) });
    void qc.invalidateQueries({ predicate: isDayQuery(deviceId, today) });
    if (previous && previous !== today) void qc.invalidateQueries({ predicate: isDayQuery(deviceId, previous) });
  }, [qc, plantId, deviceId, timeZone, source.fixedNow]);

  const refreshRef = useRef(refreshLive);
  useEffect(() => {
    refreshRef.current = refreshLive;
  }, [refreshLive]);

  useEffect(() => {
    if (!plantId || detectingDevice) return;
    let pending: ReturnType<typeof setTimeout> | null = null;
    const onSignal = () => {
      if (!deviceId) return;
      void qc.invalidateQueries({ queryKey: ['latest', deviceId] });
      void qc.invalidateQueries({ queryKey: keys.readings24h(deviceId) });
      void qc.invalidateQueries({ queryKey: ['readings', 'day', deviceId] });
      refreshRef.current();
    };
    const unsubscribe = source.subscribe(
      { deviceId, plantId },
      {
        onReading: () => {
          pending ??= setTimeout(() => {
            pending = null;
            onSignal();
          }, SIGNAL_COALESCE_MS);
        },
        onDevice: (row) => {
          const before = qc.getQueryData<Device | null>(keys.device(plantId));
          qc.setQueryData(keys.device(plantId), row);
          if (before && (before.soil_dry_raw !== row.soil_dry_raw || before.soil_wet_raw !== row.soil_wet_raw)) {
            invalidateSoilDerived(qc);
          }
          refreshRef.current();
        },
        onChatMessage: (row) => {
          addChatMessage(qc, row.kind ? row : parseChatMessage(row));
          if (row.role === 'plant') void qc.invalidateQueries({ queryKey: keys.chatUnread(plantId) });
          if (row.trigger === 'reminder') void qc.invalidateQueries({ queryKey: keys.reminders(plantId) });
          if (row.role === 'user') refreshRef.current();
        },
        onCareEvent: () => invalidateCare(qc, plantId),
        onInsight: () => void qc.invalidateQueries({ queryKey: keys.insights(plantId) }),
        onReady: (table) => {
          if (table === 'chat_messages') {
            void qc.invalidateQueries({ queryKey: keys.chat(plantId) });
            void qc.invalidateQueries({ queryKey: keys.chatUnread(plantId) });
          }
          if (table === 'care_events') invalidateCare(qc, plantId);
          if (table === 'insights') void qc.invalidateQueries({ queryKey: keys.insights(plantId) });
        },
        onReconnect: () => void qc.invalidateQueries(),
      },
    );
    return () => {
      if (pending) clearTimeout(pending);
      unsubscribe();
    };
  }, [source, qc, plantId, deviceId, detectingDevice]);

  useEffect(() => {
    const id = setInterval(() => {
      if (focusManager.isFocused()) refreshRef.current();
    }, STATUS_POLL_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timeZone || source.fixedNow) return;
    let id: ReturnType<typeof setTimeout>;
    const arm = () => {
      const end = localDayBounds(timeZone, localDate(timeZone, source.fixedNow ?? new Date())).end;
      id = setTimeout(() => {
        refreshRef.current();
        arm();
      }, end.getTime() - Date.now() + ROLLOVER_SLACK_MS);
    };
    arm();
    return () => clearTimeout(id);
  }, [timeZone, source.fixedNow]);

  const latestReadingAt = status.data?.latest_reading_at;
  const fetchedAt = status.dataUpdatedAt;

  useEffect(() => {
    if (!deviceId || !timeZone || !latestReadingAt) return;
    const today = localDate(timeZone, source.fixedNow ?? new Date());
    void qc.invalidateQueries({
      predicate: (q) =>
        q.queryKey[0] === 'day' &&
        q.queryKey[1] === deviceId &&
        q.queryKey[2] !== today &&
        q.queryKey[3] === 'offline' &&
        hasOngoingBefore(q.state.data as OfflinePeriodRow[] | undefined, latestReadingAt),
    });
  }, [qc, deviceId, timeZone, latestReadingAt, source.fixedNow]);

  useEffect(() => {
    if (source.fixedNow) return;
    const delay = statusRefetchDelayMs(latestReadingAt, new Date());
    if (delay == null) return;
    const id = setTimeout(() => refreshRef.current(), delay);
    return () => clearTimeout(id);
  }, [latestReadingAt, fetchedAt, source.fixedNow]);
}

function hasOngoingBefore(rows: OfflinePeriodRow[] | undefined, readingAt: string): boolean {
  return !!rows?.some((r) => r.ongoing && Date.parse(r.started_at) < Date.parse(readingAt));
}
