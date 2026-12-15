import { useQuery } from '@tanstack/react-query';

import { localDayBounds, type LocalDate } from '@/domain/time';
import { useDataSource } from '../context';
import { keys } from '../keys';
import { useDevice } from './device';
import { usePlant } from './plant';

const WINDOW_MS = 24 * 3_600_000;

export function useReadings24h() {
  const source = useDataSource();
  const deviceId = useDevice().data?.id;
  return useQuery({
    queryKey: keys.readings24h(deviceId ?? ''),
    enabled: !!deviceId,
    queryFn: async () => {
      const to = source.fixedNow ?? new Date();
      const rows = await source.getReadings(deviceId!, new Date(to.getTime() - WINDOW_MS), to);
      return { from: new Date(to.getTime() - WINDOW_MS), to, rows };
    },
  });
}

export function useDayReadings(date: LocalDate) {
  const source = useDataSource();
  const deviceId = useDevice().data?.id;
  const timeZone = usePlant().data?.timezone;
  return useQuery({
    queryKey: keys.readingsDay(deviceId ?? '', date, timeZone ?? ''),
    enabled: !!deviceId && !!timeZone,
    queryFn: async () => {
      const { start, end } = localDayBounds(timeZone!, date);
      const to = new Date(Math.min(source.fixedNow?.getTime() ?? Date.now(), end.getTime()));
      return { from: start, to, rows: await source.getReadings(deviceId!, start, to) };
    },
  });
}
