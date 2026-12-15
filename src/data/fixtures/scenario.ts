import { startOfLocalDay } from '@/domain/time';

const scenarios = [
  'default', 'thirsty', 'needs_light', 'too_cold', 'too_warm', 'resting', 'uneasy',
  'offline', 'empty', 'not_paired', 'unread', 'normal', 'uncalibrated', 'null-reads',
] as const;

export type FixtureScenario = (typeof scenarios)[number];

export function getFixtureScenario(value?: string | null): FixtureScenario {
  const search = (globalThis as { location?: { search?: string } }).location?.search;
  const params = new URLSearchParams(search ?? '');
  const requested = value ?? params.get('scenario') ?? params.get('fixture');
  return scenarios.find((scenario) => scenario === requested) ?? 'default';
}

export function fixtureClock(scenario: FixtureScenario, timeZone: string) {
  const minute = scenario === 'thirsty' ? 15 * 60 + 10 : scenario === 'resting' ? 22 * 60 + 10 : 18 * 60 + 20;
  return new Date(startOfLocalDay(timeZone, '2025-12-08').getTime() + minute * 60_000);
}
