import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { Text } from 'react-native';

import { ReducedMotionProvider } from '@/components/motion';
import { colors, moodColors } from '@/theme';

import {
  avatarGeometry,
  canSend,
  CareActionCard,
  CareListRow,
  CareQuickAction,
  ChatBubble,
  ChatHeader,
  Composer,
  EmptyState,
  FloatingWidget,
  IconButton,
  InAppBanner,
  insightCompactLabel,
  ListRow,
  ListSection,
  meterPosition,
  MessageMeta,
  PlainButton,
  PlantAvatar,
  PrimaryButton,
  QuickReplyChip,
  RangeMeter,
  ReadingChartCard,
  ReadingRow,
  StatusChip,
  SystemEventRow,
  TypingIndicator,
  UnreadDivider,
  unreadLabel,
  WeekStrip,
  widgetLabel,
} from '..';
import { bannerEscapes, bannerSession, focusReturnTarget, pauseStateFor, withPauseReason, type BannerPauseReason, type BannerPauseState } from '../InAppBanner';

jest.mock('expo-glass-effect', () => {
  const { View } = jest.requireActual('react-native');
  return { GlassView: View, isLiquidGlassAvailable: jest.fn(() => true) };
});
jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));

const flat = (style: unknown) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const hidden = { includeHiddenElements: true } as const;

describe('PlantAvatar', () => {
  it('keeps the Figma proportions at every size', () => {
    expect(avatarGeometry(96)).toEqual({
      mark: { left: 96 * 0.2912, top: 96 * 0.2156, width: 96 * 0.4176, height: 96 * 0.5271 },
      dot: 30,
      ring: 3,
    });
    expect(avatarGeometry(48).dot).toBe(15);
    expect(avatarGeometry(48).ring).toBe(1.5);
  });

  it('shows the mood only as the dot colour on the same sage-tint circle', async () => {
    const view = await render(<PlantAvatar size={96} mood="thirsty" testID="a" />);
    expect(flat(screen.getByTestId('a', hidden).props.style).backgroundColor).toBe(colors.brand.sageTint);
    const dot = screen.getByTestId('plant-avatar-dot', hidden);
    expect(flat(dot.props.style)).toMatchObject({ width: 30, height: 30, borderWidth: 3, borderColor: colors.surface.card });
    await view.rerender(<PlantAvatar size={96} mood="offline" testID="a" />);
    expect(flat(screen.getByTestId('a', hidden).props.style).backgroundColor).toBe(colors.brand.sageTint);
  });

  it('has no dot without a mood and is decorative without a label', async () => {
    await render(<PlantAvatar size={32} testID="a" />);
    expect(screen.queryByTestId('plant-avatar-dot', hidden)).toBeNull();
    expect(screen.queryByRole('image')).toBeNull();
  });

  it('is an image with a label when given one', async () => {
    await render(<PlantAvatar size={112} mood="thriving" accessibilityLabel="Sparks, feeling great" />);
    expect(screen.getByRole('image', { name: 'Sparks, feeling great' })).toBeTruthy();
  });

  it('uses status/warn for the undesigned uneasy mood', () => {
    expect(moodColors.uneasy).toBe(colors.status.warn);
  });
});

describe('StatusChip', () => {
  it('pairs the dot with words', async () => {
    await render(<StatusChip mood="thriving" label="Feeling great" />);
    expect(screen.getByLabelText('Status: Feeling great')).toBeTruthy();
  });
});

describe('ChatHeader', () => {
  it('opens the profile from the name and settings from the gear', async () => {
    const onPressName = jest.fn();
    const onPressSettings = jest.fn();
    await render(<ChatHeader name="Sparks" status="Feeling great, just watered" mood="thriving" onPressName={onPressName} onPressSettings={onPressSettings} />);
    expect(screen.getByText('Sparks')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Sparks, Feeling great, just watered' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
    expect(onPressName).toHaveBeenCalled();
    expect(onPressSettings).toHaveBeenCalled();
  });
});

describe('IconButton', () => {
  it('uses Liquid Glass on iOS', async () => {
    jest.mocked(isLiquidGlassAvailable).mockReturnValue(true);
    await render(<IconButton icon="settings" accessibilityLabel="Settings" testID="b" />);
    expect(screen.getByTestId('b-glass')).toBeTruthy();
  });

  it('is flat on web: card fill, hairline and soft shadow, no glass', async () => {
    const { IconButton: WebIconButton } = jest.requireActual('../IconButton.web') as typeof import('../IconButton.web');
    await render(<WebIconButton icon="settings" accessibilityLabel="Settings" testID="w" />);
    const style = flat(screen.getByRole('button', { name: 'Settings' }).props.style);
    expect(style).toMatchObject({ backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.border.subtle });
    expect(style.boxShadow).toBe('0px 2px 10px 0px #1e22190f');
    expect(screen.queryByTestId('w-glass')).toBeNull();
  });
});

describe('ChatBubble', () => {
  it('draws the plant bubble white with a hairline and the tail at the bottom left', async () => {
    await render(<ChatBubble sender="plant" device="phone" testID="p">
        {"I'm getting thirsty."}
      </ChatBubble>);
    expect(flat(screen.getByTestId('p').props.style)).toMatchObject({
      backgroundColor: colors.surface.card,
      borderBottomLeftRadius: 6,
      borderBottomRightRadius: 20,
      maxWidth: 258 + 32,
    });
  });

  it('draws your bubble olive with the tail at the bottom right', async () => {
    await render(<ChatBubble sender="user" device="desktop" testID="u">Done</ChatBubble>);
    expect(flat(screen.getByTestId('u').props.style)).toMatchObject({
      backgroundColor: colors.brand.olive,
      borderBottomRightRadius: 6,
      maxWidth: 520 + 32,
    });
  });

  it('labels the speaker', async () => {
    await render(<ChatBubble sender="plant" accessibilityLabel="Sparks said">Hello</ChatBubble>);
    expect(screen.getByLabelText('Sparks said: Hello')).toBeTruthy();
  });
});

describe('message pieces', () => {
  it('shows time and the readings basis', async () => {
    await render(<MessageMeta time="18:05" basis="Based on readings from 17:58" />);
    expect(screen.getByText('18:05,')).toBeTruthy();
    expect(screen.getByText('Based on readings from 17:58')).toBeTruthy();
  });

  it('shows the time alone when the message has no readings basis', async () => {
    await render(<MessageMeta time="18:05" />);
    expect(screen.getByText('18:05')).toBeTruthy();
  });

  it('labels the typing indicator', async () => {
    await render(<TypingIndicator name="Sparks" />);
    expect(screen.getByLabelText('Sparks is typing')).toBeTruthy();
  });

  it('renders event rows by kind', async () => {
    await render(
      <>
        <SystemEventRow kind="care" text="Watered, 18:05" />
        <SystemEventRow kind="date" text="Today, Mon Dec 8" />
        <SystemEventRow kind="alert" text="Sensor offline since 14:00" />
      </>,
    );
    expect(screen.getByLabelText('Watered, 18:05')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Today, Mon Dec 8' })).toBeTruthy();
    expect(screen.getByLabelText('Sensor offline since 14:00')).toBeTruthy();
  });

  it('counts unread messages', () => {
    expect(unreadLabel(1)).toBe('1 new message');
    expect(unreadLabel(2)).toBe('2 new messages');
  });

  it('collapses the unread divider after it is read', async () => {
    const onHidden = jest.fn();
    const view = await render(<UnreadDivider label="2 new messages" onHidden={onHidden} testID="d" />);
    expect(screen.getByLabelText('2 new messages')).toBeTruthy();
    await view.rerender(<UnreadDivider label="2 new messages" read onHidden={onHidden} testID="d" />);
    expect(screen.getByTestId('d')).toBeTruthy();
  });
});

describe('QuickReplyChip', () => {
  it('sends its label on press', async () => {
    const onPress = jest.fn();
    await render(<QuickReplyChip label="How are you feeling?" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'How are you feeling?' }));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('Composer', () => {
  it('enables send only with text and not while sending', () => {
    expect(canSend('')).toBe(false);
    expect(canSend('   ')).toBe(false);
    expect(canSend('hi')).toBe(true);
    expect(canSend('hi', { sending: true })).toBe(false);
    expect(canSend('hi', { disabled: true })).toBe(false);
  });

  it('sends, opens log care and shows the sending state', async () => {
    const onSend = jest.fn();
    const onPressPlus = jest.fn();
    const props = { onChangeText: jest.fn(), onSend, onPressPlus, placeholder: 'Message Sparks', testID: 'c' };
    const view = await render(<Composer value="" {...props} />);
    expect(screen.getByRole('button', { name: 'Send' }).props.accessibilityState).toMatchObject({ disabled: true });
    await view.rerender(<Composer value="Hello" {...props} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    expect(onSend).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Log care' }));
    expect(onPressPlus).toHaveBeenCalled();
    await view.rerender(<Composer value="Hello" sending {...props} />);
    expect(screen.getByRole('button', { name: 'Sending' }).props.accessibilityState).toMatchObject({ busy: true, disabled: true });
    await fireEvent.changeText(screen.getByLabelText('Message Sparks'), 'Hi');
    expect(props.onChangeText).toHaveBeenCalledWith('Hi');
  });
});

describe('CareActionCard', () => {
  const base = {
    title: 'Water me today?',
    body: 'About one glass, 250 ml, is perfect.',
    primary: { label: 'I watered you', onPress: jest.fn() },
    secondary: { label: 'Remind me at 18:00', onPress: jest.fn() },
    loggedTitle: 'Watered',
    loggedTime: '18:05',
  };

  it('asks with two actions', async () => {
    await render(<CareActionCard state="ask" {...base} />);
    await fireEvent.press(screen.getByRole('button', { name: 'I watered you' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Remind me at 18:00' }));
    expect(base.primary.onPress).toHaveBeenCalled();
    expect(base.secondary.onPress).toHaveBeenCalled();
  });

  it('is busy while logging and then confirms', async () => {
    const view = await render(<CareActionCard state="logging" {...base} />);
    expect(screen.getByRole('button', { name: 'I watered you' }).props.accessibilityState).toMatchObject({ busy: true });
    await view.rerender(<CareActionCard state="logged" {...base} />);
    expect(screen.getByLabelText('Logged: Watered, 18:05')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'I watered you' })).toBeNull();
  });

  it('shows the reminder in place and an inline error', async () => {
    const onPress = jest.fn();
    await render(
      <CareActionCard state="ask" {...base} secondary={{ label: 'Reminder set for 18:00', onPress, done: true }} error="Could not log that. Try again." />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Reminder set for 18:00' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('shows Logged without movement under reduced motion', async () => {
    await render(
      <ReducedMotionProvider reduced>
        <CareActionCard state="logged" {...base} />
      </ReducedMotionProvider>,
    );
    expect(screen.getByLabelText('Logged: Watered, 18:05')).toBeTruthy();
  });
});

describe('CareQuickAction', () => {
  it('is a checkbox chip', async () => {
    const onToggle = jest.fn();
    await render(<CareQuickAction kind="watered" label="Watered" selected onToggle={onToggle} />);
    const chip = screen.getByRole('checkbox', { name: 'Watered' });
    expect(chip.props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(chip);
    expect(onToggle).toHaveBeenCalled();
  });
});

describe('FloatingWidget', () => {
  it('speaks each widget in words', () => {
    expect(widgetLabel({ kind: 'mood', form: 'compact', mood: 'thirsty', headline: 'A little thirsty', detail: 'Soil is drying out' })).toBe(
      'How I feel. A little thirsty. Soil is drying out',
    );
    expect(widgetLabel({ kind: 'care', form: 'compact', streakDays: 12 })).toBe('My care. 12-day care streak');
    expect(insightCompactLabel(1)).toBe('1 new insight');
    expect(insightCompactLabel(3)).toBe('3 new insights');
    expect(insightCompactLabel(0)).toBe('Insights');
  });

  it('opens its panel on press', async () => {
    const onPress = jest.fn();
    await render(<FloatingWidget kind="mood" form="collapsed" mood="thriving" headline="Feeling great" detail="Moist soil, bright light, cozy air" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: /How I feel/ }));
    expect(onPress).toHaveBeenCalled();
  });

  it('renders every kind in both forms', async () => {
    await render(
      <>
        <FloatingWidget kind="mood" form="compact" mood="thriving" headline="Feeling great" />
        <FloatingWidget kind="care" form="compact" streakDays={12} />
        <FloatingWidget kind="insight" form="compact" title="Sunny days" newCount={1} />
        <FloatingWidget kind="care" form="collapsed" streakDays={12} detail="Care streak. Next water around Fri." />
        <FloatingWidget kind="insight" form="collapsed" title="Sunny days" detail="I drink faster on sunny days." newCount={1} />
      </>,
    );
    expect(screen.getByText('Feeling great')).toBeTruthy();
    expect(screen.getByLabelText('12-day streak')).toBeTruthy();
    expect(screen.getByText('1 new insight')).toBeTruthy();
    expect(screen.getByLabelText('12 days')).toBeTruthy();
    expect(screen.getByText('1 new')).toBeTruthy();
  });
});

describe('readings', () => {
  it('places values on the meter', () => {
    expect(meterPosition(50, { min: 0, max: 100 })).toBe(0.5);
    expect(meterPosition(-5, { min: 0, max: 100 })).toBe(0);
    expect(meterPosition(500, { min: 0, max: 100 })).toBe(1);
    expect(meterPosition(5, { min: 10, max: 10 })).toBe(0);
  });

  it('labels a reading row and greys it offline', async () => {
    await render(<ReadingRow metric="soil" label="Soil" value="Moist enough" detail="42%" meter={{ min: 0, max: 100, low: 35, high: 60, value: 42 }} offline />);
    expect(screen.getByLabelText('Soil, Moist enough, 42%, last known value')).toBeTruthy();
  });

  it('hides the meter dot without a value', async () => {
    await render(<RangeMeter min={0} max={100} low={35} high={60} value={null} color={colors.data.water} />);
    expect(screen.queryByTestId('range-meter-dot', hidden)).toBeNull();
  });

  it('wraps a chart with its summary', async () => {
    await render(
      <ReadingChartCard metric="light" label="Light" headline="Bright, indirect" footnote="1,240 lx now." chartSummary="Light over 7 days">
        <Text>chart</Text>
      </ReadingChartCard>,
    );
    expect(screen.getByRole('image', { name: 'Light over 7 days' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Bright, indirect' })).toBeTruthy();
  });
});

describe('care pieces', () => {
  it('speaks each day of the week strip', async () => {
    await render(
      <WeekStrip
        days={[
          { label: 'T', state: 'cared' },
          { label: 'Today', state: 'cared', today: true },
          { label: 'T', state: 'due' },
          { label: 'W', state: 'none' },
          { label: 'S', state: 'needs_care' },
        ]}
      />,
    );
    expect(screen.getByLabelText('Today, cared for')).toBeTruthy();
    expect(screen.getByLabelText('T, care expected')).toBeTruthy();
    expect(screen.getByLabelText('S, needed care')).toBeTruthy();
  });

  it('reads a care row in one go', async () => {
    await render(<CareListRow kind="watered" caption="Last" title="Watered today" trailing="18:05" />);
    expect(screen.getByLabelText('Last, Watered today, 18:05')).toBeTruthy();
  });
});

describe('lists', () => {
  it('renders iOS rows with chevron, check and toggle', async () => {
    const onPress = jest.fn();
    const onToggle = jest.fn();
    await render(
      <ListSection header="Check-ins" footer="I only speak up when something changes.">
        <ListRow label="Changes only" accessory="check" checked onPress={onPress} />
        <ListRow label="Quiet hours" value="22:00" accessory="chevron" onPress={onPress} separator />
        <ListRow label="Allow notifications" accessory="toggle" on onToggle={onToggle} separator />
      </ListSection>,
    );
    expect(screen.getByRole('header', { name: 'Check-ins' })).toBeTruthy();
    const check = screen.getByRole('radio', { name: 'Changes only' });
    expect(check.props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(check);
    await fireEvent.press(screen.getByRole('button', { name: 'Quiet hours, 22:00' }));
    expect(onPress).toHaveBeenCalledTimes(2);
    await fireEvent(screen.getByLabelText('Allow notifications'), 'valueChange', false);
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('lets labels wrap and stacks values at accessibility text sizes', async () => {
    const list = jest.requireActual('../List') as typeof import('../List');
    expect(list.listRowLayout(1, 2)).toEqual({ labelLines: 2, stackValue: false });
    expect(list.listRowLayout(list.ACCESSIBILITY_TEXT_SCALE, 2)).toEqual({ labelLines: undefined, stackValue: true });
    const dimensions = jest.spyOn(jest.requireActual('react-native') as typeof import('react-native'), 'useWindowDimensions');
    dimensions.mockReturnValue({ width: 402, height: 874, scale: 3, fontScale: 3.1 });
    await render(<ListRow label="Only when something changes" value="Every evening at 21:00" accessory="chevron" onPress={() => undefined} />);
    expect(screen.getByText('Only when something changes').props.numberOfLines).toBeUndefined();
    expect(screen.getByText('Every evening at 21:00').props.numberOfLines).toBeUndefined();
    dimensions.mockRestore();
  });

  it('renders the web card list', async () => {
    const web = jest.requireActual('../List.web') as typeof import('../List.web');
    const onPress = jest.fn();
    await render(
      <web.ListSection header="Notifications">
        <web.ListRow label="Email summary" subtitle="Not available yet" disabled />
        <web.ListRow label="Care reminders" accessory="chevron" onPress={onPress} separator />
      </web.ListSection>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Care reminders' }));
    expect(onPress).toHaveBeenCalled();
    expect(screen.getByText('Not available yet')).toBeTruthy();
  });
});

describe('buttons', () => {
  it('press and show busy', async () => {
    const onPress = jest.fn();
    await render(
      <>
        <PrimaryButton label="Say hello to Sparks" onPress={onPress} />
        <PlainButton label="Not now" variant="text" onPress={onPress} />
        <PrimaryButton label="Saving" loading />
      </>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Say hello to Sparks' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Not now' }));
    expect(onPress).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Saving' }).props.accessibilityState).toMatchObject({ busy: true, disabled: true });
  });
});

describe('InAppBanner', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('dismisses itself after 5 s and opens the chat on press', async () => {
    const onDismiss = jest.fn();
    const onPress = jest.fn();
    await render(<InAppBanner visible title="Sparks" body="I'm getting thirsty." onDismiss={onDismiss} onPress={onPress} />);
    expect(screen.getByRole('button', { name: "Sparks: I'm getting thirsty." })).toBeTruthy();
    await act(() => jest.advanceTimersByTime(4999));
    expect(onDismiss).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: "Sparks: I'm getting thirsty." }));
    expect(onPress).toHaveBeenCalled();
  });

  it('pauses while pressed', async () => {
    const onDismiss = jest.fn();
    await render(<InAppBanner visible title="Sparks" body="Hi" onDismiss={onDismiss} />);
    await fireEvent(screen.getByRole('button'), 'pressIn');
    await act(() => jest.advanceTimersByTime(8000));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('keeps the banner while focus stays after the pointer leaves, and dismisses once both ended', async () => {
    const onDismiss = jest.fn();
    await render(<InAppBanner visible title="Sparks" body="Hi" onDismiss={onDismiss} />);
    const banner = screen.getByRole('button');
    await fireEvent(banner, 'focus');
    await fireEvent(banner, 'hoverIn');
    await fireEvent(banner, 'hoverOut');
    await act(() => jest.advanceTimersByTime(8000));
    expect(onDismiss).not.toHaveBeenCalled();
    await fireEvent(banner, 'blur');
    await act(() => jest.advanceTimersByTime(4999));
    expect(onDismiss).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps the banner while the pointer stays after focus leaves, and dismisses once both ended', async () => {
    const onDismiss = jest.fn();
    await render(<InAppBanner visible title="Sparks" body="Hi" onDismiss={onDismiss} />);
    const banner = screen.getByRole('button');
    await fireEvent(banner, 'hoverIn');
    await fireEvent(banner, 'focus');
    await fireEvent(banner, 'blur');
    await act(() => jest.advanceTimersByTime(8000));
    expect(onDismiss).not.toHaveBeenCalled();
    await fireEvent(banner, 'hoverOut');
    await act(() => jest.advanceTimersByTime(5000));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('dismisses on Escape unless an input method composition is active', () => {
    expect(bannerEscapes({ key: 'Escape' })).toBe(true);
    expect(bannerEscapes({ key: 'Escape', isComposing: true })).toBe(false);
    expect(bannerEscapes({ key: 'Escape', keyCode: 229 })).toBe(false);
    expect(bannerEscapes({ key: 'Enter' })).toBe(false);
  });

  it('hands focus back only to a connected control outside the banner', () => {
    const inside = { focus: jest.fn(), isConnected: true };
    const banner = { contains: (node: unknown) => node === inside, addEventListener: jest.fn(), removeEventListener: jest.fn() };
    const composerField = { focus: jest.fn(), isConnected: true };
    expect(focusReturnTarget(composerField, banner)).toBe(composerField);
    expect(focusReturnTarget(inside, banner)).toBeNull();
    expect(focusReturnTarget({ focus: jest.fn(), isConnected: false }, banner)).toBeNull();
    expect(focusReturnTarget(null, banner)).toBeNull();
    expect(focusReturnTarget({}, banner)).toBeNull();
  });

  it('counts each pause reason once', () => {
    const none = new Set<BannerPauseReason>();
    const focused = withPauseReason(none, 'focus', true);
    const both = withPauseReason(focused, 'pointer', true);
    expect(withPauseReason(both, 'pointer', true)).toBe(both);
    expect([...withPauseReason(both, 'pointer', false)]).toEqual(['focus']);
    expect(withPauseReason(withPauseReason(both, 'pointer', false), 'focus', false).size).toBe(0);
    expect(withPauseReason(none, 'press', false)).toBe(none);
  });

  it('a banner hidden while hovered and focused does not leave the next banner paused', async () => {
    const onDismiss = jest.fn();
    const view = await render(<InAppBanner visible bannerKey="banner-1" title="Sparks" body="First" onDismiss={onDismiss} />);
    const first = screen.getByRole('button');
    await fireEvent(first, 'hoverIn');
    await fireEvent(first, 'focus');
    await view.rerender(<InAppBanner visible={false} bannerKey="banner-1" title="Sparks" body="First" onDismiss={onDismiss} />);
    await view.rerender(<InAppBanner visible bannerKey="banner-2" title="Sparks" body="Second" onDismiss={onDismiss} />);
    await act(() => jest.advanceTimersByTime(4999));
    expect(onDismiss).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('a new banner key clears the pause reasons of the previous banner', async () => {
    const onDismiss = jest.fn();
    const view = await render(<InAppBanner visible bannerKey="banner-1" title="Sparks" body="First" onDismiss={onDismiss} />);
    await fireEvent(screen.getByRole('button'), 'hoverIn');
    await view.rerender(<InAppBanner visible bannerKey="banner-2" title="Sparks" body="Second" onDismiss={onDismiss} />);
    await act(() => jest.advanceTimersByTime(5000));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps the pause across a text update of the same banner', async () => {
    const onDismiss = jest.fn();
    const view = await render(<InAppBanner visible bannerKey="banner-1" title="Sparks" body="First" onDismiss={onDismiss} />);
    await fireEvent(screen.getByRole('button'), 'hoverIn');
    await view.rerender(<InAppBanner visible bannerKey="banner-1" title="Sparks" body="Second" onDismiss={onDismiss} />);
    await act(() => jest.advanceTimersByTime(8000));
    expect(onDismiss).not.toHaveBeenCalled();
    await fireEvent(screen.getByRole('button'), 'hoverOut');
    await act(() => jest.advanceTimersByTime(5000));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('scopes pause reasons to one shown banner', () => {
    expect(bannerSession(false, 'banner-1')).toBeNull();
    expect(bannerSession(true, 'banner-1')).toBe('banner-1');
    expect(bannerSession(true, undefined)).toBe('shown');
    const paused: BannerPauseState = { session: 'banner-1', reasons: new Set<BannerPauseReason>(['pointer', 'focus']) };
    expect(pauseStateFor(paused, 'banner-1')).toBe(paused);
    expect(pauseStateFor(paused, null).reasons.size).toBe(0);
    expect(pauseStateFor(paused, 'banner-2')).toEqual({ session: 'banner-2', reasons: new Set() });
  });

  it('renders nothing when hidden', async () => {
    await render(<InAppBanner visible={false} title="Sparks" body="Hi" onDismiss={jest.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('EmptyState', () => {
  it('shows title, body and actions, animated or not', async () => {
    await render(
      <ReducedMotionProvider reduced>
        <EmptyState title="No messages yet" body="Say hi to Sparks." hero={<PlantAvatar size={112} />} animate>
          <QuickReplyChip label="Hi Sparks!" onPress={jest.fn()} />
        </EmptyState>
      </ReducedMotionProvider>,
    );
    expect(screen.getByRole('header', { name: 'No messages yet' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hi Sparks!' })).toBeTruthy();
  });
});

describe('AgentGallery', () => {
  it('renders every section', async () => {
    const { AgentGallery } = jest.requireActual('../gallery/AgentGallery') as typeof import('../gallery/AgentGallery');
    await render(<AgentGallery />);
    expect(screen.getByTestId('agent-gallery')).toBeTruthy();
    for (const title of ['Plant avatar and status chip', 'Motion primitives', 'In-app banner and empty states']) {
      expect(screen.getByRole('header', { name: title })).toBeTruthy();
    }
    await fireEvent(screen.getByLabelText('Reduce motion'), 'valueChange', true);
    await fireEvent.press(screen.getByRole('button', { name: 'Add a burst of 4' }));
    expect(screen.getByText('Four')).toBeTruthy();
  });
});
