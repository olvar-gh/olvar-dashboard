import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { renderApp } from '@/components/shell/testing/render-app';

import { flagStore } from '../flagStore';
import { gateFor, onboardingKey } from '../onboardingGate';

const base = { userId: 'owner', seen: false, paired: true, messageCount: 0, historyFailed: false };

describe('onboarding gate', () => {
  it('shows Meet once for a paired plant with no conversation yet', () => {
    expect(gateFor(base)).toBe('onboarding');
    expect(gateFor({ ...base, seen: true })).toBe('app');
    expect(gateFor({ ...base, messageCount: 3 })).toBe('app');
  });

  it('waits for the session, the history and the device', () => {
    expect(gateFor({ ...base, userId: undefined })).toBe('pending');
    expect(gateFor({ ...base, messageCount: undefined })).toBe('pending');
    expect(gateFor({ ...base, paired: undefined })).toBe('pending');
  });

  it('skips onboarding when there is no sensor or the history failed to load', () => {
    expect(gateFor({ ...base, paired: false })).toBe('app');
    expect(gateFor({ ...base, historyFailed: true, messageCount: undefined })).toBe('app');
  });

  it('keys the seen flag per account', () => {
    expect(onboardingKey('a')).not.toBe(onboardingKey('b'));
  });

  it('falls back to memory when device storage fails', () => {
    const store = flagStore({
      getItemSync: () => {
        throw new Error('no database');
      },
      setItemSync: () => {
        throw new Error('no database');
      },
    });
    store.set('k', '1');
    expect(store.get('k')).toBe('1');
    expect(flagStore(null).get('missing')).toBeNull();
  });
});

describe('onboarding in the app', () => {
  it('shows Meet in the empty scenario, then the conversation after Say hello', async () => {
    await renderApp('/', { scenario: 'empty' });
    expect(await screen.findByTestId('onboarding-screen')).toBeTruthy();
    expect(screen.queryByTestId('conversation-screen')).toBeNull();
    await fireEvent.press(screen.getByTestId('onboarding-start'));
    expect(await screen.findByTestId('conversation-screen')).toBeTruthy();
  });

  it('opens the conversation directly when there are messages', async () => {
    await renderApp('/', { scenario: 'thirsty' });
    expect(await screen.findByTestId('conversation-screen')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-screen')).toBeNull();
  });

  it('shows the no-sensor state instead of onboarding when the plant is not paired', async () => {
    await renderApp('/', { scenario: 'not_paired' });
    expect(await screen.findByText("I can't feel anything yet")).toBeTruthy();
    expect(screen.queryByTestId('onboarding-screen')).toBeNull();
    await waitFor(() => expect(screen.getByLabelText(/No sensor yet/)).toBeTruthy());
  });
});
