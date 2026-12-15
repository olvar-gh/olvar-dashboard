import { useCallback, useEffect, useRef, type ComponentRef } from 'react';
import { View } from 'react-native';

import { useReduceMotion } from '@/components/motion';
import { useLatest, usePlant, useThresholds } from '@/data';

import { CareTargetsCard } from './CareTargetsCard';
import { DevicesCard } from './DevicesCard';
import { PlantProfileCard } from './PlantProfileCard';
import { SettingsFrame } from './SettingsFrame';

type Section = 'plant' | 'care' | 'devices';

export function sectionScrollBehavior(reduceMotion: boolean): ScrollBehavior {
  return reduceMotion ? 'instant' : 'smooth';
}

export function SettingsOverview({ active }: { active: Section }) {
  const care = useRef<ComponentRef<typeof View>>(null);
  const devices = useRef<ComponentRef<typeof View>>(null);
  const pending = [usePlant(), useThresholds(), useLatest()].some((q) => q.isPending);
  const laidOut = useRef(false);
  const behavior = sectionScrollBehavior(useReduceMotion());
  const scrollToActive = useCallback(() => {
    const target = active === 'care' ? care.current : active === 'devices' ? devices.current : null;
    const el = target as unknown as { scrollIntoView?: (o: ScrollIntoViewOptions) => void } | null;
    if (el?.scrollIntoView) el.scrollIntoView({ block: 'start', behavior });
    else if (active === 'plant') globalThis.scrollTo?.({ top: 0, behavior });
  }, [active, behavior]);
  useEffect(scrollToActive, [scrollToActive]);
  useEffect(() => {
    if (pending || laidOut.current) return;
    laidOut.current = true;
    scrollToActive();
  }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <SettingsFrame active={active}>
      <PlantProfileCard />
      <View ref={care}>
        <CareTargetsCard />
      </View>
      <View ref={devices}>
        <DevicesCard />
      </View>
    </SettingsFrame>
  );
}
