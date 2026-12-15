import type { CareOverview, Insight, MoodKey } from '@/data';
import { formatLocalDate } from '@/domain/format';

export function showPhoneCards(mood: MoodKey | undefined, width: number, height: number, fontScale: number) {
  return !!mood && mood !== 'thriving' && mood !== 'no_data' &&
    width >= 372 && width < 768 && height >= 720 && fontScale <= 1.1;
}

export function careDetail({ next_water_hint, next_water_at }: Pick<CareOverview, 'next_water_hint' | 'next_water_at'>) {
  if (!next_water_at) return next_water_hint;
  if (next_water_hint === 'Today') return 'Water me today to keep the streak.';
  return `Next water ${next_water_hint.toLowerCase()}.`;
}

export function insightPeriod({ period_start, period_end }: Pick<Insight, 'period_start' | 'period_end'>) {
  if (period_start === period_end) return formatLocalDate(period_start, true);
  const spansYears = period_start.slice(0, 4) !== period_end.slice(0, 4);
  return `${formatLocalDate(period_start, spansYears)} to ${formatLocalDate(period_end, true)}`;
}

export function insightToOpen<T extends Pick<Insight, 'read_at'>>(newestFirst: readonly T[] | undefined): T | undefined {
  return newestFirst?.find((insight) => !insight.read_at) ?? newestFirst?.[0];
}
