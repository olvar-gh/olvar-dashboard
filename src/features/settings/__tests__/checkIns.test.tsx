import { configure } from '@testing-library/react-native';
import { router } from 'expo-router';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { renderApp, type RenderAppResult } from '@/components/shell/testing/render-app';
import { keys, type AgentSettings } from '@/data';

import type { TimeFieldProps } from '../components/TimeField';

jest.mock('../components/TimeField', () => {
  const { TextInput } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    TimeField: ({ label, value, timeZone, onChange, testID }: TimeFieldProps) => (
      <TextInput testID={testID} accessibilityLabel={`${label}, ${value}`} accessibilityHint={timeZone} value={value} onChangeText={onChange} />
    ),
  };
});

configure({ asyncUtilTimeout: 5000 });

afterEach(() => jest.restoreAllMocks());

async function expectSaved<K extends keyof AgentSettings>(app: RenderAppResult, key: K, value: AgentSettings[K]) {
  const plantId = (await app.source.getPlant())!.id;
  const cached = () => app.queryClient.getQueryData<AgentSettings>(keys.agentSettings(plantId));
  await waitFor(() => expect(cached()?.[key]).toBe(value));
  await waitFor(() => expect(app.queryClient.isMutating()).toBe(0));
  expect((await app.source.getAgentSettings(plantId))[key]).toBe(value);
}

async function open(url: string) {
  const app = await renderApp(url);
  if (app.getPathname() !== url) await act(() => router.replace(url as never));
  return app;
}

describe('Check-ins and quiet hours (iPhone)', () => {
  it('shows the three modes with the current one checked and the design copy', async () => {
    await open('/settings/check-ins');
    expect(await screen.findByText('How often Sparks checks in')).toBeTruthy();
    expect(screen.getByText('Only when something changes')).toBeTruthy();
    expect(screen.getByText('Morning, midday and evening')).toBeTruthy();
    expect(screen.getByTestId('check-in-morning_evening').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByText('During quiet hours Sparks waits and sends one summary in the morning.')).toBeTruthy();
    expect(screen.getByLabelText('From, 22:00')).toBeTruthy();
    expect(screen.getByLabelText('Until, 07:00')).toBeTruthy();
  });

  it('saves a new mode', async () => {
    const app = await open('/settings/check-ins');
    await fireEvent.press(await screen.findByTestId('check-in-three_daily'));
    await expectSaved(app, 'check_in_mode', 'three_daily');
    await waitFor(() => expect(screen.getByTestId('check-in-three_daily').props.accessibilityState).toMatchObject({ checked: true }));
  });

  it('picks a new start time in the plant time zone', async () => {
    const app = await open('/settings/check-ins');
    const from = await screen.findByTestId('quiet-from');
    expect(from.props.accessibilityHint).toBe((await app.source.getPlant())?.timezone);
    await fireEvent.changeText(from, '23:30');
    await expectSaved(app, 'quiet_start', '23:30:00');
    expect(await screen.findByLabelText('From, 23:30')).toBeTruthy();
  });

  it('refuses an Until time equal to From and says why', async () => {
    const app = await open('/settings/check-ins');
    const update = jest.spyOn(app.source, 'updateAgentSettings');
    await fireEvent.changeText(await screen.findByTestId('quiet-until'), '22:00');
    expect(await screen.findByText(/From and Until need to be different times/)).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
  });

  it('turns quiet hours off, which hides the times', async () => {
    const app = await open('/settings/check-ins');
    await fireEvent(await screen.findByLabelText('Quiet hours'), 'valueChange', false);
    await expectSaved(app, 'quiet_end', '22:00:00');
    await waitFor(() => expect(screen.queryByTestId('quiet-from')).toBeNull());
  });
});

describe('Notifications (iPhone)', () => {
  it('binds the lock screen and per-type switches to the agent settings', async () => {
    const app = await open('/settings/notifications');
    expect(await screen.findByText('Sparks can reach you')).toBeTruthy();
    expect(screen.getByText('What Sparks sends')).toBeTruthy();
    expect(screen.getByLabelText('When I need care').props.value).toBe(true);
    expect(screen.getByLabelText('Allow notifications').props.value).toBe(false);
    expect(screen.getByText('Proactive messages arrive on your lock screen and as banners.')).toBeTruthy();
    await fireEvent(screen.getByLabelText('Weekly insight'), 'valueChange', false);
    await expectSaved(app, 'notify_weekly_insight', false);
    await fireEvent(screen.getByLabelText('Show on lock screen'), 'valueChange', false);
    await expectSaved(app, 'show_on_lock_screen', false);
  });

  it('shows Email summary as not available, with no switch', async () => {
    await open('/settings/notifications');
    expect(await screen.findByText('Not available yet')).toBeTruthy();
    expect(screen.queryByLabelText('Email summary')).toBeNull();
  });
});
