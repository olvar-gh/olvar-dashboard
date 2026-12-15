import type { SemanticIconName } from '@/components/icons';
import type { AgentSettings, AgentSettingsPatch, CheckInMode } from '@/data';
import { formatTime } from '@/domain/format';
import { localDate, tzOffsetMs } from '@/domain/time';
import { colors } from '@/theme';

export type CheckInOption = {
  mode: CheckInMode;
  label: string;
  detail: string;
  icon: SemanticIconName;
};

export const CHECK_IN_OPTIONS: readonly CheckInOption[] = [
  { mode: 'changes_only', label: 'Only when something changes', detail: 'Quiet unless I need care', icon: 'chat' },
  { mode: 'morning_evening', label: 'Morning and evening', detail: 'A short hello around 07:30 and 21:00', icon: 'sparkle' },
  { mode: 'three_daily', label: 'Morning, midday and evening', detail: 'Three check-ins a day', icon: 'clock' },
];

export function checkInLabel(mode: CheckInMode): string {
  return CHECK_IN_OPTIONS.find((option) => option.mode === mode)?.label ?? CHECK_IN_OPTIONS[1].label;
}

export const DEFAULT_QUIET_START = '22:00';
export const DEFAULT_QUIET_END = '07:00';
export const MINUTES_PER_DAY = 24 * 60;

const CLOCK = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

export function parseClock(text: string): string | null {
  const match = CLOCK.exec(text.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function clockOf(dbTime: string): string {
  return parseClock(dbTime) ?? dbTime.slice(0, 5);
}

export function dbTimeOf(clock: string): string {
  return `${clock}:00`;
}

export function minutesOf(clock: string): number {
  const [hours, minutes] = clock.split(':').map(Number);
  return hours * 60 + minutes;
}

export function quietMinutes(start: string, end: string): number {
  return (minutesOf(end) - minutesOf(start) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export function crossesMidnight(start: string, end: string): boolean {
  return minutesOf(end) < minutesOf(start);
}

export function quietHoursOn(settings: Pick<AgentSettings, 'quiet_start' | 'quiet_end'>): boolean {
  return clockOf(settings.quiet_start) !== clockOf(settings.quiet_end);
}

export function quietHoursLabel(settings: Pick<AgentSettings, 'quiet_start' | 'quiet_end'>): string {
  if (!quietHoursOn(settings)) return 'Off';
  return `${clockOf(settings.quiet_start)} to ${clockOf(settings.quiet_end)}`;
}

function hoursText(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const h = hours === 1 ? '1 hour' : `${hours} hours`;
  if (rest === 0) return h;
  return hours === 0 ? `${rest} min` : `${h} ${rest} min`;
}

export function quietHoursSummary(start: string, end: string): string {
  const span = hoursText(quietMinutes(start, end));
  return crossesMidnight(start, end) ? `Overnight, ${span} until ${end} the next morning.` : `${span}, from ${start} to ${end}.`;
}

export type QuietHoursCheck = { ok: true; patch: AgentSettingsPatch } | { ok: false; error: string };

export function checkQuietHours(fromText: string, untilText: string): QuietHoursCheck {
  const from = parseClock(fromText);
  const until = parseClock(untilText);
  if (!from || !until) return { ok: false, error: 'Use a time like 22:00.' };
  if (from === until) return { ok: false, error: 'From and Until need to be different times. Turn quiet hours off instead.' };
  return { ok: true, patch: { quiet_start: dbTimeOf(from), quiet_end: dbTimeOf(until) } };
}

export function quietHoursTogglePatch(settings: Pick<AgentSettings, 'quiet_start' | 'quiet_end'>, on: boolean): AgentSettingsPatch {
  const start = clockOf(settings.quiet_start);
  if (!on) return { quiet_end: dbTimeOf(start) };
  if (start === DEFAULT_QUIET_END) return { quiet_start: dbTimeOf(DEFAULT_QUIET_START), quiet_end: dbTimeOf(DEFAULT_QUIET_END) };
  return { quiet_end: dbTimeOf(DEFAULT_QUIET_END) };
}

export function clockToInstant(clock: string, timeZone: string, reference: Date): Date {
  const [year, month, day] = localDate(timeZone, reference).split('-').map(Number);
  const [hours, minutes] = clock.split(':').map(Number);
  const wall = Date.UTC(year, month - 1, day, hours, minutes);
  const first = wall - tzOffsetMs(timeZone, wall);
  return new Date(wall - tzOffsetMs(timeZone, first));
}

export function instantToClock(instant: Date, timeZone: string): string {
  return formatTime(instant, timeZone);
}

export type NotifyKey = 'notify_care' | 'notify_morning' | 'notify_weekly_insight';

export type NotifyOption = {
  key: NotifyKey;
  label: string;
  detail: string;
  icon: SemanticIconName;
  iosTint: string;
};

export const NOTIFY_OPTIONS: readonly NotifyOption[] = [
  { key: 'notify_care', label: 'When I need care', detail: 'Thirsty, cold, too warm or dim', icon: 'water', iosTint: colors.data.water },
  { key: 'notify_morning', label: 'Morning check-in', detail: 'Around 07:30', icon: 'sparkle', iosTint: colors.data.light },
  { key: 'notify_weekly_insight', label: 'Weekly insight', detail: 'Sunday evening', icon: 'calendar', iosTint: colors.brand.sage },
];

export const EMAIL_SUMMARY = { label: 'Email summary', detail: 'Once a week to your inbox', status: 'Not available yet' } as const;

export type NotificationPermissionState = 'undetermined' | 'granted' | 'denied' | 'unsupported';

export function permissionLabel(state: NotificationPermissionState | undefined): string {
  switch (state) {
    case 'granted':
      return 'Allowed';
    case 'denied':
      return 'Off';
    case 'unsupported':
      return 'Not supported';
    default:
      return 'Not set up';
  }
}

export function iosPermissionFooter(state: NotificationPermissionState): string {
  if (state === 'denied') return 'Notifications are off for Olvar in iOS Settings. Messages still appear in the chat.';
  return 'Proactive messages arrive on your lock screen and as banners.';
}

export type WebPermissionView = { notice: string; tone: 'info' | 'warn'; action: 'allow' | 'retry' | null };

export function webPermissionView(state: NotificationPermissionState): WebPermissionView {
  switch (state) {
    case 'granted':
      return { notice: 'Notifications are on in this browser.', tone: 'info', action: null };
    case 'denied':
      return { notice: 'Notifications are blocked in this browser. Allow them in the site settings, then try again.', tone: 'warn', action: 'retry' };
    case 'unsupported':
      return { notice: 'This browser cannot show notifications. Messages still appear in the chat while Olvar is open.', tone: 'info', action: null };
    default:
      return { notice: 'Allow notifications to hear from your plant while Olvar is in the background.', tone: 'info', action: 'allow' };
  }
}

export type NotificationPermission = {
  state: NotificationPermissionState;
  request: () => Promise<NotificationPermissionState>;
  openSystemSettings: () => void;
};
