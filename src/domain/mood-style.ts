import type { SemanticIconName } from '@/components/icons';
import type { MoodKey } from '@/data/types';

type MoodColor = 'status/good' | 'data/water' | 'data/light' | 'data/temp' | 'data/humidity'
  | 'brand/olive' | 'status/warn' | 'text/tertiary';

const styles = {
  thriving: { color: 'status/good', icon: 'leaf' },
  thirsty: { color: 'data/water', icon: 'water' },
  needs_light: { color: 'data/light', icon: 'light' },
  too_cold: { color: 'data/humidity', icon: 'temperature' },
  too_warm: { color: 'data/temp', icon: 'temperature' },
  resting: { color: 'brand/olive', icon: 'moon' },
  uneasy: { color: 'status/warn', icon: 'alert' },
  offline: { color: 'text/tertiary', icon: 'offline' },
  no_data: { color: 'text/tertiary', icon: 'cpu' },
} as const satisfies Record<MoodKey, { color: MoodColor; icon: SemanticIconName }>;

export function moodStyle(key: MoodKey | null | undefined) {
  return styles[key ?? 'no_data'];
}
