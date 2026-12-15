import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { STABLE_COUNT } from '@/domain/calibration';
import { useDataSource } from '../context';
import { keys } from '../keys';
import { useLatestReadings } from './latest';
import { usePlant } from './plant';

export function useCalibrationReadings() {
  return useLatestReadings(STABLE_COUNT);
}

export function invalidateSoilDerived(qc: QueryClient) {
  for (const root of ['latest', 'readings', 'hourly', 'daily', 'status', 'day', 'care-overview', 'mood']) {
    void qc.invalidateQueries({ queryKey: [root] });
  }
}

export function useSaveCalibration() {
  const source = useDataSource();
  const qc = useQueryClient();
  const plantId = usePlant().data?.id;
  return useMutation({
    mutationFn: ({ deviceId, dryRaw, wetRaw }: { deviceId: string; dryRaw: number; wetRaw: number }) =>
      source.updateCalibration(deviceId, dryRaw, wetRaw),
    onSuccess: (device) => {
      if (plantId) qc.setQueryData(keys.device(plantId), device);
      invalidateSoilDerived(qc);
    },
  });
}
