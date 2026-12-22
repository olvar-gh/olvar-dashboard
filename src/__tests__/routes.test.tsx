import { screen, waitFor } from 'expo-router/testing-library';

import { renderApp } from '@/components/shell/testing/render-app';

const settingsRoutes: [url: string, title: string, testID: string][] = [
  ['/settings', 'Care targets', 'settings-home'],
  ['/settings/plant', 'Location', 'settings-plant-screen'],
  ['/settings/care-targets', 'Use preset', 'care-targets-screen'],
  ['/settings/devices', 'Sensor node', 'devices-screen'],
  ['/settings/account', 'Change Password', 'account-screen'],
  ['/settings/password', 'Update Password', 'password-screen'],
  ['/settings/timezone', 'Asia/Seoul (GMT+9)', 'timezone-screen'],
  ['/settings/check-ins', 'Check-ins and quiet hours', 'check-ins-screen'],
  ['/settings/notifications', 'Notifications', 'notifications-screen'],
];

const panelRoutes: [url: string, testID: string][] = [
  ['/mood', 'mood-panel'],
  ['/care', 'care-panel'],
  ['/log-care', 'log-care-panel'],
  ['/insight', 'insight-panel'],
  ['/pairing', 'pairing-panel'],
  ['/profile', 'profile-panel'],
];

const devRoutes: [url: string, testID: string][] = [
  ['/gallery', 'gallery'],
  ['/agent-gallery', 'agent-gallery-scroll'],
  ['/scenarios', 'scenarios'],
];

type JsonNode = { type: string; props: Record<string, unknown>; children: (JsonNode | string)[] | null };

function hasHeaderTitle(node: unknown, title: string): boolean {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some((n) => hasHeaderTitle(n, title));
  const n = node as JsonNode;
  if (n.type === 'RNSScreenStackHeaderConfig' && n.props.title === title) return true;
  return (n.children ?? []).some((c) => hasHeaderTitle(c, title));
}

describe('route skeleton', () => {
  it('resolves / to the conversation inside the agent shell', async () => {
    const app = await renderApp('/');
    expect(app.getPathname()).toBe('/');
    expect(await screen.findByTestId('agent-home')).toBeTruthy();
    expect(await screen.findByTestId('conversation-screen')).toBeTruthy();
    expect(screen.getByTestId('chat-header')).toBeTruthy();
    expect(screen.getByTestId('widget-pills')).toBeTruthy();
  });

  it.each(['/sensors', '/timeline'])('no longer has the v0.1.0 tab %s', async (url) => {
    await renderApp(url);
    expect(await screen.findByText('This page doesn’t exist.')).toBeTruthy();
  });

  it('sends the chat deep link to the conversation', async () => {
    const app = await renderApp('/chat');
    await waitFor(() => expect(app.getPathname()).toBe('/'));
    expect(await screen.findByTestId('agent-home')).toBeTruthy();
  });

  it.each(panelRoutes)('resolves %s to its panel over the conversation', async (url, testID) => {
    const app = await renderApp(url);
    expect(app.getPathname()).toBe(url);
    expect((await screen.findAllByTestId(testID)).length).toBeGreaterThan(0);
    expect((await screen.findAllByTestId('agent-home', { includeHiddenElements: true })).length).toBeGreaterThan(0);
  });

  it.each(settingsRoutes)('resolves %s inside the settings stack', async (url, title, testID) => {
    const app = await renderApp(url);
    expect(app.getPathname()).toBe(url);
    expect((await screen.findAllByTestId(testID)).length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.queryAllByText(title).length > 0 || hasHeaderTitle(screen.toJSON(), title)).toBe(true));
  });

  it('resolves /calibrate to the calibration sheet', async () => {
    const app = await renderApp('/calibrate');
    expect(app.getPathname()).toBe('/calibrate');
    expect(await screen.findByTestId('calibration')).toBeTruthy();
  });

  it('resolves the sign-in page when signed out', async () => {
    const app = await renderApp('/sign-in', { signedIn: false });
    expect(app.getPathname()).toBe('/sign-in');
    expect(await screen.findByTestId('sign-in')).toBeTruthy();
  });

  it.each(devRoutes)('resolves the dev page %s', async (url, testID) => {
    await renderApp(url);
    expect(await screen.findByTestId(testID)).toBeTruthy();
  });

  describe('in a production build', () => {
    const developmentBuild = __DEV__;
    const setDev = (value: boolean) => {
      Object.assign(globalThis, { __DEV__: value });
    };
    beforeEach(() => setDev(false));
    afterEach(() => setDev(developmentBuild));

    it.each(devRoutes)('shows the not-found screen for the dev page %s', async (url, testID) => {
      await renderApp(url);
      expect(await screen.findByText('This page doesn’t exist.')).toBeTruthy();
      expect(screen.queryByTestId(testID)).toBeNull();
    });

    it('shows the not-found screen instead of the sitemap', async () => {
      await renderApp('/_sitemap');
      expect(await screen.findByText('This page doesn’t exist.')).toBeTruthy();
      expect(screen.queryByTestId('expo-router-sitemap')).toBeNull();
    });
  });

  it('lists the dev pages in the sitemap during development', async () => {
    Object.defineProperty(window, 'location', { value: { origin: 'http://localhost:8081' }, configurable: true });
    try {
      await renderApp('/_sitemap');
      expect(await screen.findByTestId('expo-router-sitemap')).toBeTruthy();
      expect(screen.getByText('(dev)/_layout.tsx')).toBeTruthy();
    } finally {
      Reflect.deleteProperty(window, 'location');
    }
  });

  it('shows the not-found screen for unknown paths', async () => {
    await renderApp('/nope');
    expect(screen.getByText('This page doesn’t exist.')).toBeTruthy();
  });
});
