import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useDataSource } from '../context';
import { keys } from '../keys';
import type { PlantPatch } from '../types';
import { useSession } from './account';

export function usePlant() {
  const source = useDataSource();
  const { session } = useSession();
  return useQuery({ queryKey: keys.plant, queryFn: () => source.getPlant(), enabled: !!session });
}

export function useUpdatePlant() {
  const source = useDataSource();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ plantId, patch }: { plantId: string; patch: PlantPatch }) => source.updatePlant(plantId, patch),
    onSuccess: (plant, { patch }) => {
      qc.setQueryData(keys.plant, plant);
      void qc.invalidateQueries({ queryKey: ['thresholds', plant.id] });
      void qc.invalidateQueries({ queryKey: keys.status(plant.id) });
      void qc.invalidateQueries({ queryKey: keys.mood(plant.id) });
      void qc.invalidateQueries({ queryKey: keys.careOverview(plant.id) });
      if (patch.timezone !== undefined) {
        void qc.invalidateQueries({ queryKey: ['day'] });
        void qc.invalidateQueries({ queryKey: ['daily'] });
      }
    },
  });
}
