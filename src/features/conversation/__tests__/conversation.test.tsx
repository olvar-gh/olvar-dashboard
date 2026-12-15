import { QueryClient } from '@tanstack/react-query';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';

import { freshDeviceFlags, renderApp } from '@/components/shell/testing/render-app';
import { ChatError, createFixtureSource, DataProvider } from '@/data';

import { requestScrollToMessage } from '../messageScroll';

async function renderFullWorld(scenario: 'offline') {
  const source = createFixtureSource({ scenario });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <DataProvider source={source} queryClient={queryClient}>
      {children}
    </DataProvider>
  );
  return renderRouter('./src/app', { initialUrl: '/', wrapper });
}

const slow = { timeout: 4000 };

async function conversationReady() {
  await screen.findByTestId('conversation-messages', {}, slow);
}

describe('conversation on iOS', () => {
  beforeEach(freshDeviceFlags);
  afterEach(() => jest.restoreAllMocks());

  it('stays at the latest message while content settles after opening, until the reader drags up', async () => {
    const toEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd');
    await renderApp('/', { scenario: 'thirsty' });
    await conversationReady();
    const list = screen.getByTestId('conversation-scroll');
    const later = Date.now() + 10_000;
    const clock = jest.spyOn(Date, 'now').mockReturnValue(later);
    await fireEvent(list, 'contentSizeChange', 402, 1400);
    toEnd.mockClear();
    await fireEvent(list, 'contentSizeChange', 402, 1800);
    expect(toEnd).toHaveBeenCalledWith({ animated: false });
    clock.mockReturnValue(later + 1000);
    await fireEvent.scroll(list, {
      nativeEvent: { contentOffset: { x: 0, y: 400 }, contentSize: { width: 402, height: 1800 }, layoutMeasurement: { width: 402, height: 874 } },
    });
    toEnd.mockClear();
    await fireEvent(list, 'contentSizeChange', 402, 1900);
    expect(toEnd).toHaveBeenCalledWith({ animated: false });
    await fireEvent(list, 'scrollBeginDrag');
    await fireEvent.scroll(list, {
      nativeEvent: { contentOffset: { x: 0, y: 0 }, contentSize: { width: 402, height: 1800 }, layoutMeasurement: { width: 402, height: 874 } },
    });
    toEnd.mockClear();
    await fireEvent(list, 'contentSizeChange', 402, 2000);
    expect(toEnd).not.toHaveBeenCalled();
    clock.mockRestore();
    toEnd.mockRestore();
  });

  it('shows the day, grouped plant bubbles, your bubbles and the event row with labels', async () => {
    await renderApp('/', { scenario: 'default' });
    expect(await screen.findByText('Today, Mon Dec 8')).toBeTruthy();
    expect(screen.getByLabelText('Sparks said: Good morning! The sun is coming up and I can feel it on my leaves.')).toBeTruthy();
    expect(screen.getByLabelText('You said: Morning! Enjoy the sun.')).toBeTruthy();
    expect(screen.getByLabelText('Watered, 18:05')).toBeTruthy();
    expect(screen.getByLabelText('Logged: Watered, 18:05')).toBeTruthy();
    expect(screen.getAllByTestId('conversation-plant-group')).toHaveLength(4);
    expect(screen.getByLabelText('Message Sparks')).toBeTruthy();
  });

  it('sends a message, shows the typing indicator and the reply with new quick replies', async () => {
    await renderApp('/', { scenario: 'default' });
    await conversationReady();
    const input = screen.getByTestId('composer-input');
    await fireEvent.changeText(input, 'How are you?');
    await fireEvent.press(screen.getByTestId('composer-send'));
    expect(await screen.findByLabelText('You said: How are you?')).toBeTruthy();
    expect(await screen.findByLabelText('Sparks is typing')).toBeTruthy();
    expect(await screen.findByText(/Thanks for asking!/, {}, slow)).toBeTruthy();
    await waitFor(() => expect(screen.queryByLabelText('Sparks is typing')).toBeNull());
    expect(await screen.findByLabelText('When do I need water?')).toBeTruthy();
    expect(screen.getByLabelText('Show my readings')).toBeTruthy();
  });

  it('keeps the no-sensor setup and its actions above the history once an unpaired plant has messages', async () => {
    await renderApp('/', { scenario: 'not_paired' });
    expect(await screen.findByTestId('no-sensor')).toBeTruthy();
    await fireEvent.changeText(await screen.findByTestId('composer-input'), 'Hi');
    await fireEvent.press(screen.getByTestId('composer-send'));
    expect(await screen.findByLabelText('You said: Hi')).toBeTruthy();
    expect(screen.getByTestId('no-sensor')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pair sensor' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'How pairing works' })).toBeTruthy();
  });

  it('sends a quick reply as a message', async () => {
    await renderApp('/', { scenario: 'default' });
    await fireEvent.press(await screen.findByLabelText('What else do you need?'));
    expect(await screen.findByLabelText('You said: What else do you need?')).toBeTruthy();
    expect(await screen.findByText(/Thanks for asking!/, {}, slow)).toBeTruthy();
  });

  it('opens the care panel from an open_care quick reply', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    await fireEvent.press(await screen.findByLabelText('Show my care history'));
    await waitFor(() => expect(app.getPathname()).toBe('/care'));
  });

  it('logs care from the thirsty card: Logged, the event row and the thank-you', async () => {
    const app = await renderApp('/', { scenario: 'thirsty' });
    const card = await screen.findByTestId(/^care-card-\d+$/);
    expect(within(card).getByText('Water me today?')).toBeTruthy();
    await fireEvent.press(within(card).getByLabelText('I watered you'));
    expect(await screen.findByLabelText(/^Logged: Watered, /)).toBeTruthy();
    expect(await screen.findByText(/Thank you!/, {}, slow)).toBeTruthy();
    expect(screen.getByTestId('conversation-event')).toBeTruthy();
    const events = await app.source.listCareEvents(app.source.world.plant.id, 5);
    expect(events[0]).toMatchObject({ kind: 'watered', source: 'chat' });
  });

  it('sets the reminder from the thirsty card', async () => {
    const app = await renderApp('/', { scenario: 'thirsty' });
    await fireEvent.press(await screen.findByLabelText('Remind me at 18:00'));
    expect(await screen.findByLabelText('Reminder set for 18:00')).toBeTruthy();
    expect(await app.source.listReminders(app.source.world.plant.id)).toHaveLength(1);
  });

  it('reverses an optimistic log with an inline error when it fails', async () => {
    const app = await renderApp('/', { scenario: 'thirsty' });
    app.source.logCare = async () => {
      throw new Error('boom');
    };
    await fireEvent.press(await screen.findByLabelText('I watered you'));
    expect(await screen.findByText("Couldn't save that. Try again.")).toBeTruthy();
    expect(screen.getByLabelText('I watered you')).toBeTruthy();
  });

  it('retries a failed card log with the same idempotency key so a lost response cannot log twice', async () => {
    const app = await renderApp('/', { scenario: 'thirsty' });
    const logCare = app.source.logCare.bind(app.source);
    const keys: string[] = [];
    app.source.logCare = async (plantId, input) => {
      keys.push(input.idempotency_key);
      if (keys.length === 1) throw new Error('response lost');
      return logCare(plantId, input);
    };
    await fireEvent.press(await screen.findByLabelText('I watered you'));
    expect(await screen.findByText("Couldn't save that. Try again.")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('I watered you'));
    expect(await screen.findByLabelText(/^Logged: Watered, /)).toBeTruthy();
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it('retries a failed reminder with the same idempotency key', async () => {
    const app = await renderApp('/', { scenario: 'thirsty' });
    const createReminder = app.source.createReminder.bind(app.source);
    const keys: string[] = [];
    app.source.createReminder = async (plantId, input) => {
      keys.push(input.idempotency_key);
      if (keys.length === 1) throw new Error('response lost');
      return createReminder(plantId, input);
    };
    await fireEvent.press(await screen.findByLabelText('Remind me at 18:00'));
    expect(await screen.findByText("Couldn't save that. Try again.")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Remind me at 18:00'));
    expect(await screen.findByLabelText('Reminder set for 18:00')).toBeTruthy();
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it('shows the unread divider and fades it once read at the bottom', async () => {
    const app = await renderApp('/', { scenario: 'unread' });
    expect(await screen.findByLabelText('2 new messages')).toBeTruthy();
    await waitFor(() => expect(app.source.world.plant.chat_last_read_id).toBe(app.source.world.chat.at(-1)!.id), slow);
    await waitFor(() => expect(screen.queryByLabelText('2 new messages')).toBeNull(), slow);
  });

  it('keeps a reader opened at a notification target there: no jump to the end and nothing marked read until they drag', async () => {
    const toEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd');
    requestScrollToMessage(1);
    const app = await renderApp('/', { scenario: 'unread' });
    expect(await screen.findByLabelText('2 new messages', {}, slow)).toBeTruthy();
    const readBefore = app.source.world.plant.chat_last_read_id;
    const list = screen.getByTestId('conversation-scroll');
    const metrics = { contentSize: { width: 402, height: 1800 }, layoutMeasurement: { width: 402, height: 874 } };
    await fireEvent(list, 'contentSizeChange', 402, 1800);
    await fireEvent.scroll(list, { nativeEvent: { ...metrics, contentOffset: { x: 0, y: 800 } } });
    await fireEvent(list, 'contentSizeChange', 402, 1700);
    expect(toEnd).not.toHaveBeenCalled();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2000);
    });
    expect(app.source.world.plant.chat_last_read_id).toBe(readBefore);
    expect(screen.getByLabelText('2 new messages')).toBeTruthy();
    await fireEvent(list, 'scrollBeginDrag');
    await fireEvent.scroll(list, { nativeEvent: { ...metrics, contentOffset: { x: 0, y: 926 } } });
    await waitFor(() => expect(app.source.world.plant.chat_last_read_id).toBe(app.source.world.chat.at(-1)!.id), slow);
    toEnd.mockRestore();
  });

  it('shows the no-messages state with starter chips after onboarding', async () => {
    await renderApp('/', { scenario: 'empty' });
    await fireEvent.press(await screen.findByTestId('onboarding-start'));
    expect(await screen.findByText('Say hi to Sparks')).toBeTruthy();
    expect(screen.getByText("No messages yet. I'll check in tomorrow morning. Until then, ask me anything.")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Hi Sparks!'));
    expect(await screen.findByLabelText('You said: Hi Sparks!')).toBeTruthy();
  });

  it('puts the sensor offline row in the offline conversation', async () => {
    await renderFullWorld('offline');
    expect(await screen.findByLabelText('Sensor offline since 17:55', {}, slow)).toBeTruthy();
  });

  it('disables Send for a message over the limit and says how long it is', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    await conversationReady();
    const send = jest.spyOn(app.source, 'sendChat');
    await fireEvent.changeText(await screen.findByTestId('composer-input'), 'a'.repeat(1001));
    expect(await screen.findByText('Messages can be up to 1,000 characters. This one has 1,001.')).toBeTruthy();
    expect(screen.getByTestId('composer-send').props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByTestId('composer-send'));
    expect(send).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByTestId('composer-input'), 'a'.repeat(1000));
    expect(screen.queryByTestId('conversation-limit')).toBeNull();
    expect(screen.getByTestId('composer-send').props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('tells you when the plant needs a breather and keeps your text', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    await conversationReady();
    app.source.sendChat = async () => {
      throw new ChatError('rate_limited', 'slow down', 95);
    };
    const input = await screen.findByTestId('composer-input');
    await fireEvent.changeText(input, 'Again?');
    await fireEvent.press(screen.getByTestId('composer-send'));
    expect(await screen.findByText(/Sparks needs a breather .* You can ask again in 1:35\./)).toBeTruthy();
    expect(screen.getByTestId('composer-input').props.value).toBe('Again?');
  });

  it('offers a retry when the plant could not be reached', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    await conversationReady();
    let calls = 0;
    const original = app.source.sendChat;
    app.source.sendChat = async (...args) => {
      calls++;
      if (calls === 1) throw new ChatError('failed', 'down');
      return original(...args);
    };
    await fireEvent.changeText(await screen.findByTestId('composer-input'), 'Hello?');
    await fireEvent.press(screen.getByTestId('composer-send'));
    expect(await screen.findByText("Couldn't reach Sparks. Check your connection and try again.")).toBeTruthy();
    await act(async () => {
      await fireEvent.press(screen.getByLabelText('Retry'));
    });
    expect(await screen.findByText(/Thanks for asking!/, {}, slow)).toBeTruthy();
  });

  it('opens Log care from the composer plus button', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    await conversationReady();
    await fireEvent.press(screen.getByTestId('composer-plus'));
    await waitFor(() => expect(app.getPathname()).toBe('/log-care'));
  });
});
