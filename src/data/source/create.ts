import { getEnv } from '@/env';
import { getFixtureScenario } from '../fixtures/scenario';
import { getSupabase } from '../supabase';
import { historyControls, withHistoryControls, withProfileSaveControls } from './fixtureControls';
import { createFixtureSource } from './fixtures';
import { createSupabaseSource } from './supabase';
import type { DataSource } from './index';

const FIXTURE_REPLY_DELAY_MS = 1500;

function urlParam(name: string): string | null {
  const search = (globalThis as { location?: { search?: string } }).location?.search;
  return search ? new URLSearchParams(search).get(name) : null;
}

export function createDataSource(fixtureScenario?: string): DataSource {
  if (getEnv().dataSource === 'fixtures') {
    const source = createFixtureSource({
      scenario: getFixtureScenario(fixtureScenario),
      signedIn: urlParam('session') !== 'signed-out',
      settingsStore: (globalThis as { sessionStorage?: Storage }).sessionStorage,
      chatDelayMs: FIXTURE_REPLY_DELAY_MS,
    });
    withHistoryControls(source, historyControls(urlParam));
    return withProfileSaveControls(source, urlParam);
  }
  return createSupabaseSource(getSupabase());
}
