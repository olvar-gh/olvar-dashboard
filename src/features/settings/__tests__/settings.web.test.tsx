import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { ComponentType, ReactNode } from 'react';

import { ReducedMotionProvider } from '@/components/motion';
import { renderWithFixtures } from '@/components/shell/testing/render-app';

import { CHECK_IN_OPTIONS } from '../agentSettings';
import { CheckInsScreen } from '../screens/CheckInsScreen.web';
import { NotificationsScreen } from '../screens/NotificationsScreen.web';
import { SETTINGS_NAV } from '../web/SettingsFrame';
import { sectionScrollBehavior, SettingsOverview } from '../web/SettingsOverview';

jest.mock('@/components/ui', () => ({
  ...jest.requireActual('@/components/ui'),
  ListRow: jest.requireActual('@/components/ui/ListRow.web').ListRow,
}));

jest.mock('../web/SettingsFrame', () => ({
  ...jest.requireActual('../web/SettingsFrame'),
  SettingsFrame: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('../components/TimeField', () => jest.requireActual('../components/TimeField.web'));

configure({ asyncUtilTimeout: 5000 });

async function renderPage(_path: string, Screen: ComponentType) {
  return renderWithFixtures(<Screen />);
}

describe('desktop Check-ins', () => {
  it('lists the modes with the selected one and the settings nav', async () => {
    await renderPage('/settings/check-ins', CheckInsScreen);
    expect(await screen.findByText('How often Sparks checks in')).toBeTruthy();
    expect(screen.getByText('A short hello around 07:30 and 21:00')).toBeTruthy();
    expect(screen.getAllByText('Selected')).toHaveLength(1);
    expect(SETTINGS_NAV.map((item) => item.label)).toEqual([
      'Plant profile',
      'Care targets',
      'Check-ins',
      'Devices & calibration',
      'Notifications',
      'Account',
    ]);
  });

  it('lets every mode title and detail wrap so the phone width shows them whole', async () => {
    await renderPage('/settings/check-ins', CheckInsScreen);
    await screen.findByText('How often Sparks checks in');
    for (const option of CHECK_IN_OPTIONS) {
      expect(screen.getByText(option.label).props.numberOfLines).toBeUndefined();
      expect(screen.getByText(option.detail).props.numberOfLines).toBeUndefined();
    }
  });

  it('selects a mode and saves it', async () => {
    const { source } = await renderPage('/settings/check-ins', CheckInsScreen);
    await fireEvent.press(await screen.findByTestId('check-in-changes_only'));
    await waitFor(async () => expect((await source.getAgentSettings('p')).check_in_mode).toBe('changes_only'));
    expect(screen.getAllByText('Selected')).toHaveLength(1);
  });

  it('saves a typed Until time across midnight and refuses one equal to From', async () => {
    const { source } = await renderPage('/settings/check-ins', CheckInsScreen);
    expect(await screen.findByText('Overnight, 9 hours until 07:00 the next morning.')).toBeTruthy();
    await fireEvent(screen.getByLabelText('Until'), 'blur', { target: { value: '06:30' } });
    await waitFor(async () => expect((await source.getAgentSettings('p')).quiet_end).toBe('06:30:00'));
    await fireEvent(screen.getByLabelText('Until'), 'blur', { target: { value: '22:00' } });
    expect(await screen.findByText(/From and Until need to be different times/)).toBeTruthy();
    expect((await source.getAgentSettings('p')).quiet_end).toBe('06:30:00');
  });

  it('turns quiet hours off', async () => {
    const { source } = await renderPage('/settings/check-ins', CheckInsScreen);
    await fireEvent(await screen.findByLabelText('Quiet hours'), 'valueChange', false);
    await waitFor(async () => expect((await source.getAgentSettings('p')).quiet_end).toBe('22:00:00'));
    expect(await screen.findByTestId('quiet-off')).toBeTruthy();
  });
});

describe('desktop Notifications', () => {
  it('shows the browser permission and asks for it', async () => {
    await renderPage('/settings/notifications', NotificationsScreen);
    expect(await screen.findByText('Notifications in this browser')).toBeTruthy();
    expect(screen.getByText('Allow notifications to hear from your plant while Olvar is in the background.')).toBeTruthy();
    expect(screen.getByTestId('notifications-request')).toBeTruthy();
  });

  it('binds the three switches and marks Email summary as not available yet', async () => {
    const { source } = await renderPage('/settings/notifications', NotificationsScreen);
    expect(await screen.findByText('Not available yet')).toBeTruthy();
    expect(screen.queryByLabelText('Email summary')).toBeNull();
    await fireEvent(await screen.findByLabelText('Morning check-in'), 'valueChange', false);
    await waitFor(async () => expect((await source.getAgentSettings('p')).notify_morning).toBe(false));
  });
});

describe('desktop settings section scroll', () => {
  it('positions instantly under reduced motion and smoothly otherwise', () => {
    expect(sectionScrollBehavior(true)).toBe('instant');
    expect(sectionScrollBehavior(false)).toBe('smooth');
  });

  it.each([
    [true, 'instant'],
    [false, 'smooth'],
  ])('scrolls the overview with reduced motion %s using %s', async (reduced, behavior) => {
    const scrollTo = jest.fn();
    const original = globalThis.scrollTo;
    globalThis.scrollTo = scrollTo as typeof globalThis.scrollTo;
    try {
      await renderWithFixtures(
        <ReducedMotionProvider reduced={reduced}>
          <SettingsOverview active="plant" />
        </ReducedMotionProvider>,
      );
      await waitFor(() => expect(scrollTo).toHaveBeenCalled());
      for (const [options] of scrollTo.mock.calls) expect(options).toEqual({ top: 0, behavior });
    } finally {
      globalThis.scrollTo = original;
    }
  });
});
