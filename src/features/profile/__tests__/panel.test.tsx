import { configure, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { act } from 'expo-router/testing-library';

import { renderApp } from '@/components/shell/testing/render-app';

configure({ asyncUtilTimeout: 5000 });

const SEOUL_AFTERNOON = new Date('2025-12-08T06:30:00Z');

afterEach(() => jest.useRealTimers());

describe('profile page (iPhone)', () => {
  it('shows one avatar, the hero lines, the status chip and every section', async () => {
    jest.useFakeTimers({ now: SEOUL_AFTERNOON, advanceTimers: true });
    await renderApp('/profile');
    const panel = await screen.findByTestId('profile-panel');
    expect(await within(panel).findByText('Peace lily, living room window')).toBeTruthy();
    expect(within(panel).getByText(/^Living with you since /)).toBeTruthy();
    expect(await within(panel).findByText('Feeling great right now')).toBeTruthy();
    expect(within(panel).getAllByTestId('profile-avatar', { includeHiddenElements: true })).toHaveLength(1);
    for (const header of ['What I watch', 'Personality', 'Care history', 'Plant']) {
      expect(within(panel).getByText(header)).toBeTruthy();
    }
    expect(within(panel).getByText('From my sensors, a new reading every minute.')).toBeTruthy();
    expect(await within(panel).findByTestId('profile-care-streak')).toBeTruthy();
  });

  it('opens the plant profile editor', async () => {
    const app = await renderApp('/profile');
    if (app.getPathname() !== '/profile') await act(() => router.replace('/profile'));
    await fireEvent.press(await screen.findByTestId('profile-edit'));
    await waitFor(() => expect(app.getPathname()).toBe('/settings/plant'));
    expect(await screen.findByTestId('plant-timezone')).toBeTruthy();
  });

  it('shows the thirsty mood with the same avatar', async () => {
    await renderApp('/profile', { scenario: 'thirsty' });
    expect(await screen.findByText('A little thirsty right now')).toBeTruthy();
    expect(screen.getAllByTestId('profile-avatar', { includeHiddenElements: true })).toHaveLength(1);
  });
});
