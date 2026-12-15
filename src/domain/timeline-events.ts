import { formatDuration, formatMetric, formatSoilRaw, formatTime, truncate } from './format';
import type { DayBounds } from './time';

export type OfflinePeriodRow = {
  started_at: string;
  ended_at: string | null;
  duration_s: number;
  cause: 'device_restart' | 'no_data';
  ongoing: boolean;
};

export type ExtremumKind = 'temperature_max' | 'light_max' | 'humidity_min' | 'soil_driest';

export type Extremum = {
  kind: ExtremumKind;
  value: number | null;
  at: string | null;
  soilPct?: number | null;
};

export type TimelineEventKind = 'offline' | 'restart' | 'offline_ongoing' | ExtremumKind | 'calibration' | 'chat';

export type TimelineEvent = {
  kind: TimelineEventKind;
  at: Date | null;
  text: string;
};

const CHAT_PREVIEW_CHARS = 60;

function endTime(endedAt: string, timeZone: string, day?: DayBounds): string {
  const end = new Date(endedAt);
  if (day && end.getTime() >= day.end.getTime()) return '24:00';
  return formatTime(end, timeZone);
}

export function offlinePeriodEvent(row: OfflinePeriodRow, timeZone: string, day?: DayBounds): TimelineEvent {
  const at = new Date(row.started_at);
  const start = formatTime(at, timeZone);
  if (row.ongoing || row.ended_at == null) {
    return { kind: 'offline_ongoing', at, text: `Offline since ${start}` };
  }
  if (row.cause === 'device_restart') {
    return { kind: 'restart', at, text: `Device restarted, offline ${formatDuration(row.duration_s)}` };
  }
  return {
    kind: 'offline',
    at,
    text: `Offline ${start}–${endTime(row.ended_at, timeZone, day)} (${formatDuration(row.duration_s)})`,
  };
}

function extremumValue(e: Extremum & { value: number }): string {
  switch (e.kind) {
    case 'temperature_max':
      return `Temperature peaked at ${formatMetric('temperature', e.value)}`;
    case 'light_max':
      return `Light peaked at ${formatMetric('light', e.value)}`;
    case 'humidity_min':
      return `Humidity dropped to ${formatMetric('humidity', e.value)}`;
    case 'soil_driest':
      return e.soilPct == null
        ? `Soil was driest at ${formatSoilRaw(e.value)}`
        : `Soil was driest at ${formatMetric('soil', e.soilPct)}`;
  }
}

export function extremumEvent(e: Extremum, timeZone: string): TimelineEvent | null {
  if (e.value == null) return null;
  const text = extremumValue({ ...e, value: e.value });
  if (e.at == null) return { kind: e.kind, at: null, text };
  const at = new Date(e.at);
  return { kind: e.kind, at, text: `${text}, ${formatTime(at, timeZone)}` };
}

function inDay(t: Date, day: DayBounds): boolean {
  return t.getTime() >= day.start.getTime() && t.getTime() < day.end.getTime();
}

export function calibrationEvent(calibratedAt: string | null | undefined, day: DayBounds): TimelineEvent | null {
  if (!calibratedAt) return null;
  const at = new Date(calibratedAt);
  return inDay(at, day) ? { kind: 'calibration', at, text: 'Soil sensor calibrated' } : null;
}

export type ChatMessageRef = { content: string; created_at: string };

export function chatEvent(message: ChatMessageRef | null | undefined, plantName: string): TimelineEvent | null {
  if (!message) return null;
  return {
    kind: 'chat',
    at: new Date(message.created_at),
    text: `You asked ${plantName}: ${truncate(message.content, CHAT_PREVIEW_CHARS)}`,
  };
}

export type DayEventsInput = {
  timeZone: string;
  day: DayBounds;
  offlinePeriods?: readonly OfflinePeriodRow[];
  extrema?: readonly Extremum[];
  calibratedAt?: string | null;
  firstUserMessage?: ChatMessageRef | null;
  plantName: string;
};

export function buildDayEvents(input: DayEventsInput): TimelineEvent[] {
  const { timeZone, day } = input;
  const events: (TimelineEvent | null)[] = [
    ...(input.offlinePeriods ?? []).map((row) => offlinePeriodEvent(row, timeZone, day)),
    ...(input.extrema ?? []).map((e) => extremumEvent(e, timeZone)),
    calibrationEvent(input.calibratedAt, day),
    chatEvent(input.firstUserMessage, input.plantName),
  ];
  return events
    .filter((e): e is TimelineEvent => e != null)
    .map((e, i) => ({ e, i }))
    .sort((a, b) => {
      const ta = a.e.at?.getTime() ?? -Infinity;
      const tb = b.e.at?.getTime() ?? -Infinity;
      return tb - ta || a.i - b.i;
    })
    .map(({ e }) => e);
}
