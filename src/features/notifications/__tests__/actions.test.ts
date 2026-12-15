import {
  ACTION, categoryDefinitions, failureText, LOG_CARE_LABEL, OPEN_CHAT_LABEL, REMIND_LABEL, responseIntent, responseKey,
} from '../actions';
import { parsePushPayload, type PushPayload } from '../payload';
import { performIntent, type IntentDeps } from '../respond';

const PLANT = '00000000-0000-4000-8000-0000000000b1';
const REMIND_AT = '2026-12-08T09:00:00+00:00';
const BEFORE_REMIND = new Date('2026-12-08T08:00:00Z');
const AFTER_REMIND = new Date('2026-12-08T09:30:00Z');

function payload(overrides: Record<string, unknown> = {}): PushPayload {
  const parsed = parsePushPayload({
    title: 'Sparks', body: 'Water me today?', plant_id: PLANT, message_id: 130, category: 'CARE_PROMPT',
    trigger: 'mood_change', care_kind: 'watered', remind_at: REMIND_AT, ...overrides,
  });
  if (!parsed) throw new Error('invalid payload');
  return parsed;
}

function deps(overrides: Partial<IntentDeps> = {}) {
  return {
    logCare: jest.fn(async () => undefined),
    createReminder: jest.fn(async () => undefined),
    openConversation: jest.fn(),
    ...overrides,
  };
}

describe('notification categories', () => {
  it('registers CARE_PROMPT_REMIND with log, remind and open, CARE_PROMPT with log and open, MESSAGE with open', () => {
    const open = { identifier: ACTION.open, buttonTitle: OPEN_CHAT_LABEL };
    const log = { identifier: ACTION.logCare, buttonTitle: 'Log it' };
    expect(categoryDefinitions()).toEqual([
      { identifier: 'CARE_PROMPT_REMIND', actions: [log, { identifier: 'REMIND', buttonTitle: 'Remind me later' }, open] },
      { identifier: 'CARE_PROMPT', actions: [log, open] },
      { identifier: 'MESSAGE', actions: [{ identifier: ACTION.open, buttonTitle: 'Open chat' }] },
    ]);
    expect(REMIND_LABEL).toBe('Remind me later');
  });

  it('uses titles that stay true for every care kind and reminder slot a push can carry', () => {
    const titles = categoryDefinitions().flatMap((category) => category.actions.map((action) => action.buttonTitle));
    for (const title of titles) {
      expect(title).not.toMatch(/\d{1,2}:\d{2}/);
      expect(title).not.toMatch(/water|mist|mov|fertili|repot/i);
    }
  });

  it('acts on the payload kind, whatever the button says', () => {
    const moved = payload({ care_kind: 'moved', remind_at: '2026-12-09T11:00:00+00:00' });
    expect(LOG_CARE_LABEL).toBe('Log it');
    expect(responseIntent(ACTION.logCare, moved)).toEqual({ type: 'log_care', messageId: 130, kind: 'moved' });
  });
});

describe('remind action', () => {
  const remindPayload = (overrides: Record<string, unknown> = {}) => payload({ category: 'CARE_PROMPT_REMIND', ...overrides });

  it('creates the reminder for a future remind_at on CARE_PROMPT_REMIND', () => {
    expect(responseIntent(ACTION.remind, remindPayload(), BEFORE_REMIND)).toEqual({
      type: 'remind', messageId: 130, kind: 'watered', remindAt: REMIND_AT,
    });
  });

  it('only opens the chat when remind_at is in the past at response time', () => {
    expect(responseIntent(ACTION.remind, remindPayload(), AFTER_REMIND)).toEqual({ type: 'open', messageId: 130 });
  });

  it('only opens the chat when remind_at is missing or unparsable', () => {
    expect(responseIntent(ACTION.remind, remindPayload({ remind_at: null }), BEFORE_REMIND)).toEqual({ type: 'open', messageId: 130 });
    expect(responseIntent(ACTION.remind, remindPayload({ remind_at: 'tomorrow' }), BEFORE_REMIND)).toEqual({ type: 'open', messageId: 130 });
  });

  it('never reminds from a CARE_PROMPT or MESSAGE push', () => {
    expect(responseIntent(ACTION.remind, payload(), BEFORE_REMIND)).toEqual({ type: 'open', messageId: 130 });
    expect(responseIntent(ACTION.remind, payload({ category: 'MESSAGE' }), BEFORE_REMIND)).toEqual({ type: 'open', messageId: 130 });
  });

  it('logs the payload kind from CARE_PROMPT_REMIND too', () => {
    expect(responseIntent(ACTION.logCare, remindPayload({ care_kind: 'misted' }), BEFORE_REMIND)).toEqual({
      type: 'log_care', messageId: 130, kind: 'misted',
    });
  });
});

describe('response routing', () => {
  it('logs the card kind for the log action', () => {
    expect(responseIntent(ACTION.logCare, payload())).toEqual({ type: 'log_care', messageId: 130, kind: 'watered' });
  });

  it('only opens the chat for a tap or a plain message', () => {
    expect(responseIntent('expo.modules.notifications.actions.DEFAULT', payload())).toEqual({ type: 'open', messageId: 130 });
    expect(responseIntent(ACTION.open, payload())).toEqual({ type: 'open', messageId: 130 });
    expect(responseIntent(ACTION.logCare, payload({ category: 'MESSAGE' }))).toEqual({ type: 'open', messageId: 130 });
  });

  it('keys each response by notification and action so it is handled once', () => {
    expect(responseKey('n-1', ACTION.logCare)).toBe('n-1:LOG_CARE');
    expect(responseKey('n-1', ACTION.open)).not.toBe(responseKey('n-1', ACTION.logCare));
  });
});

describe('performing a response', () => {
  it('opens the chat at the message and logs care from the notification', async () => {
    const d = deps();
    await expect(performIntent({ type: 'log_care', messageId: 130, kind: 'watered' }, d)).resolves.toBe('done');
    expect(d.openConversation).toHaveBeenCalledWith(130);
    expect(d.logCare).toHaveBeenCalledWith({ kinds: ['watered'], source: 'notification', source_message_id: 130 });
  });

  it('only opens the chat for an open intent', async () => {
    const d = deps();
    await expect(performIntent({ type: 'open', messageId: 9 }, d)).resolves.toBe('opened');
    expect(d.openConversation).toHaveBeenCalledWith(9);
    expect(d.logCare).not.toHaveBeenCalled();
  });

  it('opens the chat at the message and creates the reminder through the data layer', async () => {
    const d = deps();
    const intent = { type: 'remind', messageId: 130, kind: 'watered', remindAt: REMIND_AT } as const;
    await expect(performIntent(intent, d)).resolves.toBe('done');
    expect(d.openConversation).toHaveBeenCalledWith(130);
    expect(d.createReminder).toHaveBeenCalledWith({ remind_at: REMIND_AT, source_message_id: 130, kind: 'watered' });
    expect(d.logCare).not.toHaveBeenCalled();
  });

  it('reports a failed reminder with the failure text and keeps the chat open', async () => {
    const d = deps({ createReminder: jest.fn(async () => Promise.reject(new Error('offline'))) });
    const intent = { type: 'remind', messageId: 130, kind: 'watered', remindAt: REMIND_AT } as const;
    await expect(performIntent(intent, d)).resolves.toBe('failed');
    expect(d.openConversation).toHaveBeenCalledWith(130);
    expect(failureText(intent)).toMatch(/did not save/);
  });

  it('reports a failure and keeps the chat open at the message', async () => {
    const d = deps({ logCare: jest.fn(async () => Promise.reject(new Error('offline'))) });
    const intent = { type: 'log_care', messageId: 130, kind: 'watered' } as const;
    await expect(performIntent(intent, d)).resolves.toBe('failed');
    expect(d.openConversation).toHaveBeenCalledWith(130);
    expect(failureText(intent)).toMatch(/did not log/);
    expect(failureText({ type: 'open', messageId: 1 })).toBe('');
  });
});
