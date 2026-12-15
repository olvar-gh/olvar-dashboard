import { useDevice, useMood, usePlant, type MoodKey, type Plant, type PlantMood } from '@/data';

export const FALLBACK_PLANT_NAME = 'your plant';

export const NO_SENSOR_STATUS = 'No sensor yet';

export type AgentPlant = {
  plant: Plant | null | undefined;
  name: string;
  mood: PlantMood | undefined;
  moodKey: MoodKey;
  status: string;
  paired: boolean | undefined;
  isLoading: boolean;
};

export function agentStatus(mood: PlantMood | undefined, paired: boolean | undefined): string {
  if (paired === false) return NO_SENSOR_STATUS;
  return mood?.headline ?? '';
}

export function agentMoodKey(mood: PlantMood | undefined, paired: boolean | undefined): MoodKey {
  if (paired === false) return 'no_data';
  return mood?.mood ?? 'no_data';
}

export function useAgentPlant(): AgentPlant {
  const plant = usePlant();
  const mood = useMood();
  const device = useDevice();
  const paired = device.data === undefined ? undefined : device.data !== null;
  const name = plant.data?.nickname?.trim() || FALLBACK_PLANT_NAME;
  return {
    plant: plant.data,
    name,
    mood: mood.data,
    moodKey: agentMoodKey(mood.data, paired),
    status: agentStatus(mood.data, paired),
    paired,
    isLoading: plant.isPending || (!!plant.data && (mood.isPending || device.isPending)),
  };
}
