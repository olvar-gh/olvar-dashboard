import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { FIXTURE_EMAIL, FIXTURE_PASSWORD } from '@/data/fixtures/generate';

import { renderApp } from '../testing/render-app';

describe('session gate', () => {
  it('sends a signed-out deep link to sign in, then back after signing in', async () => {
    const app = await renderApp('/settings/devices', { signedIn: false });
    await waitFor(() => expect(app.getPathname()).toBe('/sign-in'));
    expect(app.getSearchParams()).toEqual({ next: '/settings/devices' });

    await fireEvent.changeText(screen.getByTestId('sign-in-email'), FIXTURE_EMAIL);
    await fireEvent.changeText(screen.getByTestId('sign-in-password'), FIXTURE_PASSWORD);
    await fireEvent.press(screen.getByTestId('sign-in-submit'));

    await waitFor(() => expect(app.getPathname()).toBe('/settings/devices'));
    expect((await screen.findAllByTestId('devices-screen')).length).toBeGreaterThan(0);
  });

  it('keeps the message of a signed-out push link through sign in', async () => {
    const app = await renderApp('/?message=130', { signedIn: false });
    await waitFor(() => expect(app.getPathname()).toBe('/sign-in'));
    expect(app.getSearchParams()).toEqual({ next: '/?message=130' });

    await fireEvent.changeText(screen.getByTestId('sign-in-email'), FIXTURE_EMAIL);
    await fireEvent.changeText(screen.getByTestId('sign-in-password'), FIXTURE_PASSWORD);
    await fireEvent.press(screen.getByTestId('sign-in-submit'));

    await waitFor(() => expect(app.getPathname()).toBe('/'));
    expect(app.getSearchParams()).toEqual({ message: '130' });
  });

  it('keeps a signed-out visitor of / on sign in without a next parameter', async () => {
    const app = await renderApp('/', { signedIn: false });
    await waitFor(() => expect(app.getPathname()).toBe('/sign-in'));
    expect(app.getSearchParams()).toEqual({});
  });

  it('sends a signed-in visitor of sign-in into the app', async () => {
    const app = await renderApp('/sign-in');
    await waitFor(() => expect(app.getPathname()).toBe('/'));
  });

  it('returns to sign in when the owner signs out', async () => {
    const app = await renderApp('/');
    expect(await screen.findByTestId('agent-home')).toBeTruthy();
    await act(async () => {
      await app.source.auth.signOut();
    });
    await waitFor(() => expect(app.getPathname()).toBe('/sign-in'));
  });

  it('shows the setup empty state when there is no plant row', async () => {
    await renderApp('/', { noPlant: true });
    expect(await screen.findByTestId('no-plant')).toBeTruthy();
    expect(screen.getByText('No plant set up yet')).toBeTruthy();
    expect(screen.queryByTestId('agent-home')).toBeNull();
  });

  it('offers a retry instead of an empty view when the plant fails to load on a cold start', async () => {
    await renderApp('/', { plantFailures: 1 });
    expect(await screen.findByTestId('plant-load-error')).toBeTruthy();
    expect(screen.queryByTestId('agent-home')).toBeNull();
    await fireEvent.press(screen.getByText('Try again'));
    expect(await screen.findByTestId('agent-home')).toBeTruthy();
    expect(screen.queryByTestId('plant-load-error')).toBeNull();
  });
});
