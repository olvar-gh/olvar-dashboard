import { createContext, useContext, type ReactNode } from 'react';
import { Platform, Settings } from 'react-native';

import { getFixtureScenario, type FixtureScenario } from '@/data';
import { getEnv } from '@/env';

export const SCENARIO_LAUNCH_ARGUMENT = 'olvarScenario';

export const agentScenarios = [
  'default',
  'thirsty',
  'needs_light',
  'too_cold',
  'too_warm',
  'resting',
  'uneasy',
  'offline',
  'empty',
  'not_paired',
  'unread',
] as const satisfies readonly FixtureScenario[];

export function scenarioSwitchEnabled(): boolean {
  return getEnv().dataSource === 'fixtures';
}

function launchArgument(): string | null {
  if (Platform.OS !== 'ios') return null;
  try {
    const value: unknown = Settings.get(SCENARIO_LAUNCH_ARGUMENT);
    return typeof value === 'string' ? value : null;
  } catch {
    return null;
  }
}

export function initialScenario(): FixtureScenario {
  return getFixtureScenario(launchArgument());
}

export function rememberScenario(scenario: FixtureScenario): void {
  if (Platform.OS !== 'ios') return;
  try {
    Settings.set({ [SCENARIO_LAUNCH_ARGUMENT]: scenario });
  } catch {
    return;
  }
}

export type ScenarioSwitch = {
  scenario: FixtureScenario;
  choose: (scenario: FixtureScenario) => void;
};

const ScenarioContext = createContext<ScenarioSwitch | null>(null);

export function ScenarioProvider({ value, children }: { value: ScenarioSwitch | null; children: ReactNode }) {
  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>;
}

export function useScenarioSwitch(): ScenarioSwitch | null {
  return useContext(ScenarioContext);
}
