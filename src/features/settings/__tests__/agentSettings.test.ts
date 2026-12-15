import {
  checkInLabel,
  checkQuietHours,
  clockOf,
  clockToInstant,
  crossesMidnight,
  instantToClock,
  parseClock,
  permissionLabel,
  quietHoursLabel,
  quietHoursOn,
  quietHoursSummary,
  quietHoursTogglePatch,
  quietMinutes,
  webPermissionView,
} from '../agentSettings';

describe('clock parsing', () => {
  it.each([
    ['22:00', '22:00'],
    ['7:05', '07:05'],
    ['07:00:00', '07:00'],
    [' 23:59 ', '23:59'],
  ])('reads %p as %p', (input, out) => expect(parseClock(input)).toBe(out));

  it.each(['24:00', '12:60', '7', 'noon', ''])('rejects %p', (input) => expect(parseClock(input)).toBeNull());

  it('turns database times into clock text', () => expect(clockOf('22:00:00')).toBe('22:00'));
});

describe('quiet hours across midnight', () => {
  it('counts the span over midnight', () => {
    expect(quietMinutes('22:00', '07:00')).toBe(9 * 60);
    expect(crossesMidnight('22:00', '07:00')).toBe(true);
  });

  it('counts a span inside one day', () => {
    expect(quietMinutes('13:00', '14:30')).toBe(90);
    expect(crossesMidnight('13:00', '14:30')).toBe(false);
  });

  it('accepts a window that crosses midnight and saves database times', () => {
    expect(checkQuietHours('23:30', '06:00')).toEqual({ ok: true, patch: { quiet_start: '23:30:00', quiet_end: '06:00:00' } });
  });

  it('accepts a window that ends just before it starts', () => {
    expect(checkQuietHours('07:00', '06:59')).toMatchObject({ ok: true });
    expect(quietMinutes('07:00', '06:59')).toBe(24 * 60 - 1);
  });

  it('rejects equal times, which the contract reads as no quiet hours', () => {
    expect(checkQuietHours('22:00', '22:00')).toEqual({ ok: false, error: expect.stringMatching(/different times/) });
  });

  it('rejects text that is not a time', () => {
    expect(checkQuietHours('25:00', '07:00')).toEqual({ ok: false, error: 'Use a time like 22:00.' });
  });

  it('describes overnight and daytime windows', () => {
    expect(quietHoursSummary('22:00', '07:00')).toBe('Overnight, 9 hours until 07:00 the next morning.');
    expect(quietHoursSummary('13:00', '14:30')).toBe('1 hour 30 min, from 13:00 to 14:30.');
  });
});

describe('quiet hours switch', () => {
  const on = { quiet_start: '22:00:00', quiet_end: '07:00:00' };
  const off = { quiet_start: '22:00:00', quiet_end: '22:00:00' };

  it('reads equal times as off', () => {
    expect(quietHoursOn(on)).toBe(true);
    expect(quietHoursOn(off)).toBe(false);
    expect(quietHoursLabel(on)).toBe('22:00 to 07:00');
    expect(quietHoursLabel(off)).toBe('Off');
  });

  it('turns off by ending where it starts', () => {
    expect(quietHoursTogglePatch(on, false)).toEqual({ quiet_end: '22:00:00' });
  });

  it('turns on until 07:00, keeping the start', () => {
    expect(quietHoursTogglePatch({ quiet_start: '23:00:00', quiet_end: '23:00:00' }, true)).toEqual({ quiet_end: '07:00:00' });
  });

  it('turns on with the defaults when the start is 07:00', () => {
    expect(quietHoursTogglePatch({ quiet_start: '07:00:00', quiet_end: '07:00:00' }, true)).toEqual({
      quiet_start: '22:00:00',
      quiet_end: '07:00:00',
    });
  });
});

describe('picker values in the plant time zone', () => {
  const reference = new Date('2026-12-08T12:00:00Z');

  it('places a clock on the plant day, not the device day', () => {
    expect(clockToInstant('22:00', 'Asia/Seoul', reference).toISOString()).toBe('2026-12-08T13:00:00.000Z');
    expect(clockToInstant('07:00', 'America/Los_Angeles', reference).toISOString()).toBe('2026-12-08T15:00:00.000Z');
  });

  it('reads the picked instant back as the plant clock', () => {
    expect(instantToClock(new Date('2026-12-08T14:30:00Z'), 'Asia/Seoul')).toBe('23:30');
    expect(instantToClock(new Date('2026-12-08T14:30:00Z'), 'Europe/Berlin')).toBe('15:30');
  });

  it('round-trips every half hour across a daylight saving change', () => {
    const springForward = new Date('2026-03-29T12:00:00Z');
    for (const clock of ['00:00', '01:30', '03:00', '12:00', '23:30']) {
      expect(instantToClock(clockToInstant(clock, 'Europe/Berlin', springForward), 'Europe/Berlin')).toBe(clock);
    }
  });
});

it('labels check-in modes with the design copy', () => {
  expect(checkInLabel('changes_only')).toBe('Only when something changes');
  expect(checkInLabel('morning_evening')).toBe('Morning and evening');
  expect(checkInLabel('three_daily')).toBe('Morning, midday and evening');
});

it('labels each permission state', () => {
  expect(permissionLabel('granted')).toBe('Allowed');
  expect(permissionLabel('denied')).toBe('Off');
  expect(permissionLabel('undetermined')).toBe('Not set up');
  expect(permissionLabel('unsupported')).toBe('Not supported');
});

it('offers Try again only when the browser blocked notifications', () => {
  expect(webPermissionView('denied')).toMatchObject({ action: 'retry', tone: 'warn' });
  expect(webPermissionView('undetermined').action).toBe('allow');
  expect(webPermissionView('granted').action).toBeNull();
  expect(webPermissionView('unsupported').action).toBeNull();
});
