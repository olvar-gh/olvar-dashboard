import type { AgentSettings, CareOverview, PlantStatus, PlantWithProfile } from '@/data';

import { identityLine, personalityText, profileView, streakText, talkLabel, timesIn30Days, weekdayDate } from '../model';

const plant = {
  id: 'p',
  nickname: 'Sparks',
  location: 'Living room',
  timezone: 'Asia/Seoul',
  created_at: '2026-09-14T03:00:00Z',
  profile: { id: 1, common_name: 'Peace lily', scientific_name: 'Spathiphyllum spp.', thresholds: {} },
} as unknown as PlantWithProfile;

const status = {
  soil_label: 'Moist enough',
  light_label: 'Bright, indirect',
  temperature_label: 'Comfortable',
  humidity_label: null,
} as unknown as PlantStatus;

const care = {
  streak_days: 13,
  counts_30d: { watered: 9, misted: 0, fertilised: 1, repotted: 0, moved: 0 },
  last_by_kind: { watered: null, misted: null, fertilised: '2026-11-23T01:00:00Z', repotted: null, moved: null },
} as unknown as CareOverview;

const settings = { check_in_mode: 'changes_only' } as AgentSettings;

const base = { plant, moodKey: 'thriving' as const, statusText: 'Feeling great', paired: true, status, settings, care };

describe('profile view model', () => {
  it('builds the hero lines of the A07 frame', () => {
    const view = profileView(base);
    expect(view.identity).toBe('Peace lily, living room');
    expect(view.since).toBe('Living with you since Sep 14, 2026');
    expect(view.drawerDetail).toBe('Peace lily, living room. Living with you since Sep 14, 2026.');
    expect(view.status).toEqual({ mood: 'thriving', label: 'Feeling great right now' });
  });

  it('lists the four metrics with the server labels and a true cadence', () => {
    const view = profileView(base);
    expect(view.watch.map((r) => [r.label, r.value])).toEqual([
      ['Soil moisture', 'Moist enough'],
      ['Light', 'Bright, indirect'],
      ['Warmth', 'Comfortable'],
      ['Air humidity', 'No reading yet'],
    ]);
    expect(view.watchFooter).toBe('From my sensors, a new reading every minute.');
    expect(view.watchFooter).not.toMatch(/15 minutes/);
  });

  it('derives personality and I talk from the check-in mode', () => {
    const view = profileView(base);
    expect(view.personality).toBe("I'm warm, a little playful and never naggy. I message you when something changes and stay quiet the rest of the time.");
    expect(view.personalityRows.map((r) => r.value)).toEqual(['Warm and short', 'When something changes']);
    expect(talkLabel('three_daily')).toBe('Three times a day');
    expect(personalityText('morning_evening')).toMatch(/morning and evening/);
  });

  it('summarises the care history from care_overview', () => {
    const view = profileView(base);
    expect(view.care?.map((r) => [r.label, r.value])).toEqual([
      ['Care streak', '13 days'],
      ['Watered', '9 times in 30 days'],
      ['Last fertilised', 'Mon, Nov 23'],
      ['Repotted', 'Not yet'],
    ]);
  });

  it('lists the plant facts', () => {
    expect(profileView(base).facts.map((r) => [r.label, r.value])).toEqual([
      ['Species', 'Peace lily'],
      ['Spot', 'Living room'],
      ['With you since', 'Sep 14, 2026'],
    ]);
  });

  it('waits for care data instead of showing zeros', () => {
    expect(profileView({ ...base, care: undefined }).care).toBeNull();
  });

  it('explains an unpaired plant instead of empty readings', () => {
    const view = profileView({ ...base, paired: false, moodKey: 'no_data', statusText: 'No sensor yet', status: null });
    expect(view.status).toEqual({ mood: 'no_data', label: 'No sensor yet' });
    expect(new Set(view.watch.map((r) => r.value))).toEqual(new Set(['No sensor yet']));
    expect(view.watchFooter).toBe('Pair a sensor so I can watch these for you.');
  });

  it('keeps the mood key of the header for every mood', () => {
    for (const moodKey of ['thirsty', 'offline', 'resting'] as const) {
      expect(profileView({ ...base, moodKey }).status?.mood).toBe(moodKey);
    }
  });
});

describe('formatting', () => {
  it('drops the spot when there is none', () => {
    expect(identityLine({ ...plant, location: null })).toBe('Peace lily');
  });

  it('formats counts, streaks and weekday dates', () => {
    expect(timesIn30Days(0)).toBe('Not in 30 days');
    expect(timesIn30Days(1)).toBe('Once in 30 days');
    expect(streakText(1)).toBe('1 day');
    expect(weekdayDate('2026-11-22T20:00:00Z', 'Asia/Seoul')).toBe('Mon, Nov 23');
  });
});
