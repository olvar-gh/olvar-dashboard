import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';

import { addDays, localDate } from '@/domain/time';

import { definedValues, normalizeSeries, splitSegments, valueDomain, weekDays, type Band, type SeriesPoint } from '../scales';

export const PLOT_WIDTH = 336;
export const PLOT_HEIGHT = 82;
const INSET = 5;
const HOUR = 3_600_000;

export function weekWindow(now: Date, zone: string) {
  const days = weekDays(addDays(localDate(zone, now), -6), zone);
  return {
    start: days[0].start, end: now.getTime(),
    labels: days.map((day, index) => index === 6 ? 'Today' : day.label.slice(0, 3)),
  };
}

export function weeklyPlot(
  week: ReturnType<typeof weekWindow>, series: readonly SeriesPoint[], latest: SeriesPoint, band: Band | null,
) {
  const domain = [week.start, week.end] as const;
  const last = normalizeSeries([latest], domain)[0];
  const points = normalizeSeries(series, domain).filter((p) => !last || p.t < last.t);
  if (last) points.push(last);
  const values = definedValues(points);
  if (!values.length) return null;
  const axis = valueDomain(values, { include: [band?.min, band?.max] });
  const x = scaleLinear(domain, [INSET, PLOT_WIDTH - INSET]);
  const y = scaleLinear(axis.domain, [PLOT_HEIGHT - INSET, INSET]);
  const path = line<[number, number]>();
  const runs = splitSegments(points, 1.5 * HOUR).map((segment) => {
    const coords = segment.map((p): [number, number] => [x(p.t), y(p.v)]);
    const length = coords.reduce((sum, [px, py], i) =>
      i ? sum + Math.hypot(px - coords[i - 1][0], py - coords[i - 1][1]) : 0, 0);
    return { d: path(coords)!, length: Math.ceil(length), start: coords[0] };
  });
  return {
    runs,
    min: Math.min(...values),
    max: Math.max(...values),
    band: band && { y: y(band.max), height: y(band.min) - y(band.max) },
    marker: last?.v != null ? { x: x(last.t), y: y(last.v) } : null,
  };
}

export type WeekPlot = NonNullable<ReturnType<typeof weeklyPlot>>;
