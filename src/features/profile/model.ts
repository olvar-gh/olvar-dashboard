import type { SemanticIconName } from '@/components/icons';
import type { AgentSettings, CareKind, CareOverview, CheckInMode, MoodKey, PlantStatus, PlantWithProfile } from '@/data';
import { addedDate, plantKind } from '@/features/settings/model';
import { colors } from '@/theme';

export type ProfileRow = {
  key: string;
  label: string;
  value: string;
  icon: SemanticIconName;
  iosTint: string;
};

export type ProfileView = {
  identity: string;
  since: string;
  drawerDetail: string;
  status: { mood: MoodKey; label: string } | null;
  watch: ProfileRow[];
  watchFooter: string;
  personality: string;
  personalityRows: ProfileRow[];
  personalityFooter: string;
  care: ProfileRow[] | null;
  facts: ProfileRow[];
};

export type ProfileInputs = {
  plant: PlantWithProfile;
  moodKey: MoodKey;
  statusText: string;
  paired: boolean | undefined;
  status: PlantStatus | null | undefined;
  settings: AgentSettings | null | undefined;
  care: CareOverview | null | undefined;
};

export const SENSOR_CADENCE = 'a new reading every minute';

export const TONE = 'Warm and short';

const TALK: Record<CheckInMode, string> = {
  changes_only: 'When something changes',
  morning_evening: 'Morning and evening',
  three_daily: 'Three times a day',
};

const RHYTHM: Record<CheckInMode, string> = {
  changes_only: 'I message you when something changes and stay quiet the rest of the time.',
  morning_evening: 'I say hello in the morning and evening, and message you right away when something changes.',
  three_daily: 'I check in morning, midday and evening, and message you right away when something changes.',
};

const PERSONALITY_BASE = "I'm warm, a little playful and never naggy.";

export function talkLabel(mode: CheckInMode | undefined): string {
  return mode ? TALK[mode] : TALK.morning_evening;
}

export function personalityText(mode: CheckInMode | undefined): string {
  return `${PERSONALITY_BASE} ${RHYTHM[mode ?? 'morning_evening']}`;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function identityLine(plant: Pick<PlantWithProfile, 'location' | 'profile'>): string {
  const kind = plantKind(plant.profile);
  const spot = plant.location?.trim();
  return spot ? `${kind}, ${lowerFirst(spot)}` : kind;
}

const dayFormatters = new Map<string, Intl.DateTimeFormat>();

export function weekdayDate(at: string | Date, timeZone: string): string {
  let f = dayFormatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', month: 'short', day: 'numeric' });
    dayFormatters.set(timeZone, f);
  }
  return f.format(new Date(at));
}

export function timesIn30Days(count: number): string {
  if (count === 0) return 'Not in 30 days';
  if (count === 1) return 'Once in 30 days';
  return `${count} times in 30 days`;
}

export function streakText(days: number): string {
  return days === 1 ? '1 day' : `${days} days`;
}

type WatchMetric = { key: 'soil' | 'light' | 'temperature' | 'humidity'; label: string; icon: SemanticIconName; iosTint: string };

const WATCH: readonly WatchMetric[] = [
  { key: 'soil', label: 'Soil moisture', icon: 'water', iosTint: colors.data.water },
  { key: 'light', label: 'Light', icon: 'light', iosTint: colors.data.light },
  { key: 'temperature', label: 'Warmth', icon: 'temperature', iosTint: colors.data.temp },
  { key: 'humidity', label: 'Air humidity', icon: 'humidity', iosTint: colors.data.humidity },
];

function watchValue(metric: WatchMetric['key'], status: PlantStatus | null | undefined, paired: boolean | undefined): string {
  if (paired === false) return 'No sensor yet';
  const label = status?.[`${metric}_label`];
  return label?.trim() || 'No reading yet';
}

function lastOf(care: CareOverview, kind: CareKind, timeZone: string): string {
  const at = care.last_by_kind[kind];
  return at ? weekdayDate(at, timeZone) : 'Not yet';
}

export function profileView(i: ProfileInputs): ProfileView {
  const { plant } = i;
  const identity = identityLine(plant);
  const sinceDate = addedDate(plant.created_at, plant.timezone);
  const since = `Living with you since ${sinceDate}`;
  const mode = i.settings?.check_in_mode;
  const showStatus = i.paired !== false && i.statusText.trim() !== '';
  return {
    identity,
    since,
    drawerDetail: `${identity}. ${since}.`,
    status: i.paired === false
      ? { mood: 'no_data', label: i.statusText }
      : showStatus
        ? { mood: i.moodKey, label: `${i.statusText} right now` }
        : null,
    watch: WATCH.map((m) => ({ key: m.key, label: m.label, value: watchValue(m.key, i.status, i.paired), icon: m.icon, iosTint: m.iosTint })),
    watchFooter: i.paired === false ? 'Pair a sensor so I can watch these for you.' : `From my sensors, ${SENSOR_CADENCE}.`,
    personality: personalityText(mode),
    personalityRows: [
      { key: 'tone', label: 'Tone', value: TONE, icon: 'chat', iosTint: colors.brand.sage },
      { key: 'talk', label: 'I talk', value: talkLabel(mode), icon: 'bell', iosTint: colors.brand.sage },
    ],
    personalityFooter: 'Change how often I check in under Settings.',
    care: i.care
      ? [
          { key: 'streak', label: 'Care streak', value: streakText(i.care.streak_days), icon: 'sprout', iosTint: colors.brand.olive },
          { key: 'watered', label: 'Watered', value: timesIn30Days(i.care.counts_30d.watered ?? 0), icon: 'water', iosTint: colors.data.water },
          { key: 'fertilised', label: 'Last fertilised', value: lastOf(i.care, 'fertilised', plant.timezone), icon: 'sparkle', iosTint: colors.data.light },
          { key: 'repotted', label: 'Repotted', value: lastOf(i.care, 'repotted', plant.timezone), icon: 'leaf', iosTint: colors.brand.sage },
        ]
      : null,
    facts: [
      { key: 'species', label: 'Species', value: plantKind(plant.profile), icon: 'leaf', iosTint: colors.brand.sage },
      { key: 'spot', label: 'Spot', value: plant.location?.trim() || 'Not set', icon: 'spot', iosTint: colors.brand.sage },
      { key: 'since', label: 'With you since', value: sinceDate, icon: 'calendar', iosTint: colors.brand.sage },
    ],
  };
}
