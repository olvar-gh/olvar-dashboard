import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { haptic } from '@/components/motion';
import { CARE_PAGE_SIZE, createFixtureSource, DataError, DataProvider } from '@/data';
import { advance, settle } from '@/data/testing/render-with-data';

import { CarePanel, LogCarePanel } from '..';

jest.mock('../WhenField', () => ({ WhenField: () => null }));
jest.mock('@/components/motion/haptics', () => ({ haptic: jest.fn() }));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

async function show(Panel: typeof CarePanel, source = createFixtureSource({ scenario: 'default', days: 2 })) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const onClose = jest.fn();
  const tree = (
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 0, left: 0, bottom: 34, right: 0 } }}>
      <DataProvider source={source} queryClient={client}>
        <Panel onClose={onClose} params={{}} presentation="sheet" />
      </DataProvider>
    </SafeAreaProvider>
  );
  await render(tree);
  await settle(() => !!screen.queryByTestId(Panel === CarePanel ? 'care-streak' : 'log-care-submit'), 100);
  return { source, onClose };
}

it('previews the pending actions, confirms a single save, then closes after the check animation', async () => {
  const { source, onClose } = await show(LogCarePanel);
  let finish!: () => void;
  const save = source.logCare;
  const requests = jest.spyOn(source, 'logCare').mockImplementationOnce(async (...args) => {
    await new Promise<void>(resolve => { finish = resolve; });
    return save(...args);
  });
  expect(screen.getByTestId('log-care-submit')).toBeDisabled();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Watered' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Moved' }));
  await fireEvent.changeText(screen.getByLabelText('Note'), '  By the window  ');
  await fireEvent.press(screen.getByRole('button', { name: 'Log 2 actions' }));
  await settle(() => !!screen.queryByText(/Saving, Watered and moved/));
  await advance(1000);
  expect(onClose).not.toHaveBeenCalled();
  expect(haptic).not.toHaveBeenCalledWith('success');
  finish();
  await settle(() => !!screen.queryByText(/Logged, Watered and moved/));
  expect(haptic).toHaveBeenCalledWith('success');
  expect(requests).toHaveBeenCalledTimes(1);
  expect(requests.mock.calls[0][1]).toMatchObject({ kinds: ['watered', 'moved'], note: 'By the window', source: 'quick_action' });
  const rows = await source.listCareEvents(source.world.plant.id, 2);
  expect(rows.map(row => row.kind)).toEqual(['moved', 'watered']);
  expect(source.world.chat.slice(-2).map(message => message.kind)).toEqual(['event', 'text']);
  await advance(400);
  expect(onClose).not.toHaveBeenCalled();
  await advance(400);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('keeps the panel and draft after a lost response and retries without duplicating care', async () => {
  const { source, onClose } = await show(LogCarePanel);
  const save = source.logCare;
  const requests = jest.spyOn(source, 'logCare').mockImplementationOnce(async (...args) => {
    await save(...args);
    throw new DataError('Lost response', 'network');
  });
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Misted' }));
  await fireEvent.changeText(screen.getByLabelText('Note'), 'Light mist');
  await fireEvent.press(screen.getByRole('button', { name: 'Log misted' }));
  await settle(() => !!screen.queryByText(/Couldn’t save/));
  await advance(1000);
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole('checkbox', { name: 'Misted' })).toBeChecked();
  expect(screen.getByDisplayValue('Light mist')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  await settle(() => !!screen.queryByText(/Logged, Misted/));
  expect(requests.mock.calls[1][1]).toEqual(requests.mock.calls[0][1]);
  const rows = await source.listCareEvents(source.world.plant.id, CARE_PAGE_SIZE);
  expect(rows.filter(row => row.note === 'Light mist')).toHaveLength(1);
  await advance(1000);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('shows the fixture streak, forecast and chat history in plant time', async () => {
  await show(CarePanel);
  expect(screen.getByLabelText('13-day care streak')).toBeTruthy();
  expect(screen.getByText('Water around Fri, Dec 12')).toBeTruthy();
  expect(screen.getByText('Today, Mon Dec 8')).toBeTruthy();
  const today = within(screen.getByTestId('care-history-2025-12-08'));
  expect(today.getByText('Logged from the chat')).toBeTruthy();
  expect(today.getByText('18:05')).toBeTruthy();
});

it('shows an empty history for a new plant', async () => {
  await show(CarePanel, createFixtureSource({ scenario: 'empty', days: 2 }));
  expect(screen.getByRole('header', { name: 'No care logged yet' })).toBeTruthy();
  expect(screen.getByText('Your first care entry will appear here.')).toBeTruthy();
});

it('pages to the first entry without splitting a day across two sections', async () => {
  const source = createFixtureSource({ scenario: 'default', days: 2 });
  for (let i = 0; i < CARE_PAGE_SIZE; i++) {
    await source.logCare(source.world.plant.id, { kinds: ['moved'], idempotency_key: `move-key-${i}` });
  }
  await show(CarePanel, source);
  expect(screen.queryByText('Logged from the chat')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Show earlier care' }));
  await settle(() => !!screen.queryByText('Logged from the chat'));
  expect(screen.getByText('Today, Mon Dec 8')).toBeTruthy();
  expect(screen.getByText('Sat, Nov 22')).toBeTruthy();
  expect(screen.queryByText('Show earlier care')).toBeNull();
});
