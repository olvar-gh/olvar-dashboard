import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { renderRouter, type RenderRouterResult } from 'expo-router/testing-library';
import type { ComponentType, ReactElement, ReactNode } from 'react';

import { DataProvider } from '@/data';
import type { FixtureScenario } from '@/data/fixtures/generate';
import { createFixtureSource, type FixtureSource } from '@/data/source/fixtures';
import { deviceFlags } from '@/features/shell/deviceFlags';
import { flagStore } from '@/features/shell/flagStore';

export function freshDeviceFlags() {
  const store = flagStore(null);
  jest.spyOn(deviceFlags, 'get').mockImplementation(store.get);
  jest.spyOn(deviceFlags, 'set').mockImplementation(store.set);
}

export type RenderAppOptions = {
  signedIn?: boolean;
  scenario?: FixtureScenario;
  noPlant?: boolean;
  plantFailures?: number;
  now?: Date;
  prepare?: (source: FixtureSource) => void;
  overrides?: Record<string, ComponentType>;
};

export type RenderAppResult = RenderRouterResult & { source: FixtureSource; queryClient: QueryClient };

function fixtureData(options: RenderAppOptions) {
  const source = createFixtureSource({
    days: 2,
    signedIn: options.signedIn,
    scenario: options.scenario,
    now: options.now,
  });
  if (options.noPlant) source.getPlant = async () => null;
  options.prepare?.(source);
  const failures = { left: options.plantFailures ?? 0 };
  if (failures.left > 0) {
    const getPlant = source.getPlant.bind(source);
    source.getPlant = async () => {
      if (failures.left > 0) {
        failures.left -= 1;
        throw new Error('network');
      }
      return getPlant();
    };
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <DataProvider source={source} queryClient={queryClient}>
      {children}
    </DataProvider>
  );
  return { source, queryClient, wrapper };
}

export async function renderApp(url: string, options: RenderAppOptions = {}): Promise<RenderAppResult> {
  const { source, queryClient, wrapper } = fixtureData(options);
  const appDir = './src/app';
  const app = options.overrides ? { appDir, overrides: options.overrides } : appDir;
  const rendered = await renderRouter(app, { initialUrl: url, wrapper });
  return Object.assign(rendered, { source, queryClient });
}

export async function renderWithFixtures(ui: ReactElement, options: RenderAppOptions = {}) {
  const { source, queryClient, wrapper } = fixtureData(options);
  const rendered = await render(ui, { wrapper });
  return Object.assign(rendered, { source, queryClient });
}
