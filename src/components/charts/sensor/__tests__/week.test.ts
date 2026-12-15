import { PLOT_HEIGHT, PLOT_WIDTH, weeklyPlot, weekWindow } from '../week';

const now = new Date('2025-12-07T17:15:00Z');
const week = weekWindow(now, 'Asia/Seoul');
const hour = 3_600_000;
const latest = { t: now, v: 42 };

describe('seven local days of readings', () => {
  it('ends at the plant’s today, including partial days and DST changes', () => {
    expect(week.labels).toEqual(['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Today']);
    expect(week.start).toBe(Date.parse('2025-12-01T15:00:00Z'));
    const spring = weekWindow(new Date('2025-03-10T16:00:00Z'), 'America/New_York');
    expect(spring.end - spring.start).toBe((6 * 24 + 11) * hour);
  });

  it('includes both ideal bounds when the latest reading is outside the band', () => {
    const plot = weeklyPlot(week, [], latest, { min: 10, max: 30 })!;
    expect(plot.marker?.x).toBe(PLOT_WIDTH - 5);
    expect(plot.marker!.y).toBeLessThan(plot.band!.y);
    expect(plot.band!.height).toBeGreaterThan(0);
    expect(plot.band!.height + plot.band!.y).toBeLessThan(PLOT_HEIGHT);
    expect(plot.min).toBe(42);
    expect(plot.max).toBe(42);
  });

  it('clips the week, splits missing buckets and failed reads, and retains zero', () => {
    const points = [-1, 0, 1, 2, 3, 6, 7].map((i) => ({ t: week.start + i * hour, v: i === 2 ? null : i }));
    const plot = weeklyPlot(week, [...points, { t: week.end + 1, v: 400 }], latest, null)!;
    expect(plot).toMatchObject({ band: null, min: 0, max: 42 });
    expect(plot.runs).toHaveLength(4);
    expect(plot.runs[0].length).toBeGreaterThan(0);
    expect(plot.runs[1].length).toBe(0);
  });

  it('does not move an offline point to now or replace a failed read with an average', () => {
    const t = week.end - hour;
    const plot = weeklyPlot(week, [{ t, v: 40 }], { t, v: 32 }, null)!;
    expect(plot.marker!.x).toBeLessThan(PLOT_WIDTH - 5);
    expect(plot.max).toBe(32);
    expect(weeklyPlot(week, [{ t, v: 36 }], { t: now, v: null }, null)?.marker).toBeNull();
    expect(weeklyPlot(week, [], { t: week.start - hour, v: 50 }, null)).toBeNull();
    expect(weeklyPlot(week, [], { t: now, v: null }, { min: 20, max: 60 })).toBeNull();
  });
});
