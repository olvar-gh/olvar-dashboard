import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { freshDeviceFlags, renderApp } from '@/components/shell/testing/render-app';

describe('usePanel on iOS', () => {
  beforeEach(freshDeviceFlags);
  afterEach(() => jest.restoreAllMocks());

  it('opens the Mood widget as a sheet route and closes back to the conversation', async () => {
    const app = await renderApp('/');
    await fireEvent.press(await screen.findByTestId('widget-mood'));
    await waitFor(() => expect(app.getPathname()).toBe('/mood'));
    expect((await screen.findAllByTestId('mood-panel')).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByTestId('mood-panel-close'));
    await waitFor(() => expect(app.getPathname()).toBe('/'));
  });

  it('opens Log care from the composer plus button', async () => {
    const app = await renderApp('/');
    await fireEvent.press(await screen.findByTestId('composer-plus'));
    await waitFor(() => expect(app.getPathname()).toBe('/log-care'));
  });

  it('pushes the profile page from the plant name', async () => {
    const app = await renderApp('/');
    await fireEvent.press(await screen.findByLabelText(/^Sparks, /));
    await waitFor(() => expect(app.getPathname()).toBe('/profile'));
    expect((await screen.findAllByTestId('profile-panel')).length).toBeGreaterThan(0);
  });

  it('closes a deep-linked sheet to the conversation even without history', async () => {
    const app = await renderApp('/care');
    await fireEvent.press((await screen.findAllByTestId('care-panel-close'))[0]);
    await waitFor(() => expect(app.getPathname()).toBe('/'));
  });

  it('opens Settings from the header gear', async () => {
    const app = await renderApp('/');
    await fireEvent.press(await screen.findByTestId('chat-header-settings'));
    await waitFor(() => expect(app.getPathname()).toBe('/settings'));
  });
});
