import { createFixtureSource, type FixtureScenario } from '@/data';
import { FIXTURE_DEVICE_ID, FIXTURE_PLANT_ID, SPATHIPHYLLUM_THRESHOLDS } from '@/data/fixtures/generate';
import { isCalibrated } from '@/domain/calibration';

import { moodSubtitle, readingModels } from '../model';

async function fixture(scenario: FixtureScenario) {
  const source = createFixtureSource({ scenario, days: 7 });
  const [latest] = await source.getLatestReadings(FIXTURE_DEVICE_ID, 1);
  const mood = await source.getMood(FIXTURE_PLANT_ID);
  const status = await source.getStatus(FIXTURE_PLANT_ID);
  const thresholds = await source.getEffectiveThresholds(FIXTURE_PLANT_ID);
  const rows = latest && readingModels(latest, status, thresholds ?? undefined, isCalibrated(source.world.device), mood.mood === 'offline');
  return { rows, mood, latest, status, now: source.world.now, zone: source.world.timeZone };
}

describe('Mood readings', () => {
  it.each([
    ['thirsty', 'soil', '28%', 'Getting dry'], ['too_cold', 'warmth', '15°C', 'A bit cold'],
    ['too_warm', 'warmth', '31°C', 'A bit warm'], ['needs_light', 'light', '240 lx', 'Needs more light'],
    ['uneasy', 'air', '32%', 'Air a bit dry'],
  ] as const)('%s displays the affected metric with the plant_status_v word', async (scenario, metric, detail, words) => {
    const { rows } = await fixture(scenario);
    expect(rows.find((row) => row.metric === metric)).toMatchObject({ words, detail });
  });

  it.each(['default', 'resting', 'empty', 'unread'] as const)('formats readings and time for %s', async (scenario) => {
    const { rows, mood, latest, now, zone } = await fixture(scenario);
    expect(mood.mood).toBe(scenario === 'resting' ? 'resting' : 'thriving');
    expect(rows.map(({ detail }) => detail)).toEqual(['42%', '1,240 lx', '23.4°C', '58%']);
    expect(moodSubtitle(mood, latest.recorded_at, now, zone)).toBe('Updated 2 min ago from my soil sensor');
  });

  it('uses effective targets for the meter and the chart without inventing missing bands', async () => {
    const { latest, status } = await fixture('default');
    const [soil, light, warmth] = readingModels(latest, status, {
      soil_pct: { ok_low: 35, ok_high: 60 }, temperature_c: { ok_low: 28, ok_high: 16 },
    }, true, false);
    expect(soil.meter).toEqual({ value: 42, low: 35, high: 60, min: 0, max: 100 });
    expect(soil.band).toEqual({ min: 35, max: 60 });
    expect(soil.footnote).toBe('42% now. Ideal 35 to 60%.');
    expect(light.meter).toBeNull();
    expect(warmth.band).toBeNull();
  });

  it('distinguishes a failed read from raw soil and never plots a percentage band for raw data', async () => {
    const { rows } = await fixture('uncalibrated');
    expect(rows[0]).toMatchObject({ raw: true, meter: null, band: null, words: 'Not calibrated' });
    expect(rows[0].footnote).toContain(' raw');
    const failed = await fixture('null-reads');
    expect(failed.rows[0]).toMatchObject({ raw: false, value: null, words: 'No reading', meter: null });
    expect(failed.rows[2].detail).toBeUndefined();
    expect(failed.rows[0].band?.min).toBe(SPATHIPHYLLUM_THRESHOLDS.soil_pct?.ok_low);
  });

  it('does not present a fresh timestamp before a sensor is paired', async () => {
    const { rows, mood, now, zone } = await fixture('not_paired');
    expect(mood.mood).toBe('no_data');
    expect(rows).toBeUndefined();
    expect(moodSubtitle(mood, null, now, zone)).toBeUndefined();
  });

  it('uses plant local offline time and reports last known values', async () => {
    const { mood, latest, rows, now, zone } = await fixture('offline');
    expect(moodSubtitle(mood, latest.recorded_at, now, zone, new Date('2025-12-08T08:56:00Z'))).toBe('Sensor offline since 17:56');
    expect(rows[0].headline).toMatch(/^Last known/);
    expect(rows[0].footnote).toContain('Last reading 42%');
    expect(rows[0].footnote).not.toContain('now');
  });
});
