import { act, fireEvent, screen } from 'expo-router/testing-library';
import { router } from 'expo-router';
import { Text } from 'react-native';

import { hrefs } from '@/components/shell';
import { renderApp } from '@/components/shell/testing/render-app';

function flakyScreen(testID: string) {
  const state = { fails: true };
  function FlakyScreen() {
    if (state.fails) throw new Error(`${testID} render failed`);
    return <Text testID={testID}>Recovered</Text>;
  }
  return { FlakyScreen, recover: () => (state.fails = false) };
}

async function expectFallbackThenRetry(recover: () => void, recoveredTestID: string) {
  expect(await screen.findByTestId('route-error')).toBeTruthy();
  expect(screen.getByText('Something went wrong')).toBeTruthy();
  expect(screen.getByText('This screen couldn’t be shown.')).toBeTruthy();
  expect(screen.queryByText(/render failed/)).toBeNull();

  recover();
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));

  expect(await screen.findByTestId(recoveredTestID)).toBeTruthy();
  expect(screen.queryByTestId('route-error')).toBeNull();
}

describe('route error boundary', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps the navigation history when a pushed screen throws and Try again renders it again', async () => {
    const profile = flakyScreen('recovered-profile');
    const app = await renderApp(hrefs.home, { overrides: { '(app)/profile': profile.FlakyScreen } });
    expect(await screen.findByTestId('agent-home')).toBeTruthy();

    await act(async () => router.push(hrefs.profile));
    await expectFallbackThenRetry(profile.recover, 'recovered-profile');

    expect(app.getPathname()).toBe(hrefs.profile);
    expect(screen.queryAllByTestId('agent-home', { includeHiddenElements: true }).length).toBeGreaterThan(0);
    expect(router.canGoBack()).toBe(true);
  });

  it('catches a throwing screen inside a nested stack', async () => {
    const timezone = flakyScreen('recovered-timezone');
    const app = await renderApp('/settings/timezone', { overrides: { '(app)/settings/timezone': timezone.FlakyScreen } });

    await expectFallbackThenRetry(timezone.recover, 'recovered-timezone');
    expect(app.getPathname()).toBe('/settings/timezone');
  });

  it('catches a throwing layout with the root boundary', async () => {
    const layout = flakyScreen('recovered-layout');
    await renderApp('/sign-in', { signedIn: false, overrides: { '(auth)/_layout': layout.FlakyScreen } });

    await expectFallbackThenRetry(layout.recover, 'recovered-layout');
  });
});
