import { screen } from 'expo-router/testing-library';

import { renderApp } from '../testing/render-app';
import { pushedStackOptions, sheetOptions } from '../stackOptions';

type State = { routes: { name: string; state?: State }[]; index?: number };

function routeNames(state: State | undefined): string[] {
  return (state?.routes ?? []).map((r) => r.name);
}

function appStack(state: State | undefined): State | undefined {
  for (const route of state?.routes ?? []) {
    if (route.name === '(app)') return route.state;
    const found = appStack(route.state);
    if (found) return found;
  }
  return undefined;
}

describe('pushed stacks', () => {
  const navigation = (keys: string[]) => ({ getState: () => ({ routes: keys.map((key) => ({ key })) }) });

  it('puts the back item on the first screen, whichever screen that is', () => {
    expect(pushedStackOptions({ route: { key: 'account' }, navigation: navigation(['account']) })).toHaveProperty(
      'unstable_headerLeftItems'
    );
    expect(
      pushedStackOptions({ route: { key: 'index' }, navigation: navigation(['index', 'account']) })
    ).toHaveProperty('unstable_headerLeftItems');
    expect(
      pushedStackOptions({ route: { key: 'account' }, navigation: navigation(['index', 'account']) })
    ).not.toHaveProperty('unstable_headerLeftItems');
  });

  it('presents panels as form sheets with a grabber and the given detents', () => {
    expect(sheetOptions([1])).toMatchObject({
      presentation: 'formSheet',
      sheetGrabberVisible: true,
      sheetAllowedDetents: [1],
      headerShown: false,
    });
  });

  it.each([
    ['/calibrate', 'calibration', 'calibrate'],
    ['/settings/account', 'account-screen', 'settings'],
    ['/mood', 'mood-panel', 'mood'],
    ['/care', 'care-panel', 'care'],
    ['/profile', 'profile-panel', 'profile'],
  ])('a deep link to %s opens over the conversation', async (url, testID, route) => {
    const app = await renderApp(url);
    expect((await screen.findAllByTestId(testID)).length).toBeGreaterThan(0);
    const names = routeNames(appStack(app.getRouterState() as State));
    expect(names[0]).toBe('index');
    expect(names[names.length - 1]).toBe(route);
  });
});
