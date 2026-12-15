import type { Metric, RangeMeterValue } from '@/components/agent';
import type { Band } from '@/components/charts/scales';
import { latestValue, METRICS, valueText, type MetricKey, type MetricSpec } from '@/components/charts/sensor/model';
import { targetBand, type PlantMood, type PlantStatus, type Reading, type Thresholds } from '@/data';
import { formatAge, formatNumber, formatTime, secondsSince } from '@/domain/format';

const names: Record<MetricKey, { metric: Metric; label: string; title: string }> = {
  soil: { metric: 'soil', label: 'Soil', title: 'Soil moisture' },
  light: { metric: 'light', label: 'Light', title: 'Light' },
  temperature: { metric: 'warmth', label: 'Warmth', title: 'Warmth' },
  humidity: { metric: 'air', label: 'Air', title: 'Air humidity' },
};

export function moodSubtitle(mood: PlantMood, readingAt: string | null, now: Date, zone: string, offlineSince?: Date | null) {
  if (mood.mood === 'offline' || offlineSince) {
    const since = offlineSince ?? mood.since ?? readingAt;
    return since ? `Sensor offline since ${formatTime(since, zone)}` : 'Sensor offline';
  }
  if (!readingAt || mood.mood === 'no_data') return undefined;
  return `Updated ${formatAge(secondsSince(readingAt, now))} from my soil sensor`;
}

function readingNumber(spec: MetricSpec, value: number, calibrated: boolean) {
  return spec.key === 'temperature' && Number.isInteger(value) ? formatNumber(value) : valueText(spec, value, calibrated);
}

function meterFor(spec: MetricSpec, value: number | null, band: Band | null): RangeMeterValue | null {
  if (!band || value == null) return null;
  const { min: low, max: high } = band;
  const upper = spec.key === 'light' ? high * 1.5 : spec.key === 'temperature' ? 40 : 100;
  return { min: Math.min(0, low, value), max: Math.max(upper, high, value), low, high, value };
}

export function readingModels(
  latest: Reading, status: PlantStatus | null, thresholds: Thresholds | undefined, calibrated: boolean, offline: boolean,
) {
  return METRICS.map((spec) => {
    const raw = spec.key === 'soil' && !calibrated;
    const target = raw ? null : targetBand(thresholds, spec.threshold);
    const band = target && target.min < target.max ? target : null;
    const value = latestValue(latest, spec, calibrated);
    const label = status?.[spec.labelColumn];
    const words = value == null ? 'No reading' : raw ? 'Not calibrated' : label || 'Reading available';
    const unit = raw ? ' raw' : spec.key === 'light' ? ' lx' : spec.unit;
    const number = (v: number) => readingNumber(spec, v, calibrated);
    const format = (v: number) => number(v) + unit;
    const detail = value == null ? undefined : format(value);
    const headline = offline && detail ? `Last known: ${words.charAt(0).toLowerCase()}${words.slice(1)}` : words;
    const current = detail ? (offline ? `Last reading ${detail}.` : `${detail} now.`) : 'No current reading.';
    const ideal = band ? ` Ideal ${number(band.min)} to ${format(band.max)}.` : '';
    return {
      ...names[spec.key], key: spec.key, value, words, detail, headline, band, format, raw,
      meter: meterFor(spec, value, band),
      footnote: current + (raw ? ' Calibrate to see moisture as a percentage.' : ideal),
    };
  });
}

export type MoodReading = ReturnType<typeof readingModels>[number];
