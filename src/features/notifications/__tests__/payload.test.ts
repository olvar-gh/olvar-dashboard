import { parseChatMessage } from '@/data';

import {
  isAgentMessage, parsePushPayload, payloadForMessage, payloadFromNotification, PUSH_BODY_LIMIT, truncateBody,
  type NotificationLike,
} from '../payload';

const PLANT = '00000000-0000-4000-8000-0000000000b1';

const carePrompt = {
  title: 'Sparks',
  body: "I'm a little thirsty. Water me today?",
  plant_id: PLANT,
  message_id: 130,
  category: 'CARE_PROMPT',
  trigger: 'mood_change',
  care_kind: 'watered',
  remind_at: '2026-12-08T09:00:00+00:00',
};

function notification(content: Partial<NotificationLike['request']['content']>, trigger?: unknown): NotificationLike {
  return {
    request: {
      identifier: 'n-1',
      content: { title: 'Sparks', body: 'Hello', data: null, ...content },
      trigger,
    },
  };
}

describe('push payload parsing', () => {
  it('reads the contract payload of a care prompt', () => {
    expect(parsePushPayload(carePrompt)).toEqual(carePrompt);
  });

  it('accepts the JSON text a Web Push message carries', () => {
    expect(parsePushPayload(JSON.stringify(carePrompt))?.message_id).toBe(130);
  });

  it('drops the care keys of a plain message and fills the optional keys with null', () => {
    const payload = parsePushPayload({ ...carePrompt, category: 'MESSAGE', trigger: undefined });
    expect(payload).toMatchObject({ category: 'MESSAGE', care_kind: null, remind_at: null, trigger: null });
  });

  it('keeps the care kind and remind_at of a CARE_PROMPT_REMIND push', () => {
    const payload = parsePushPayload({ ...carePrompt, category: 'CARE_PROMPT_REMIND', message_id: 37 });
    expect(payload).toMatchObject({ category: 'CARE_PROMPT_REMIND', message_id: 37, care_kind: 'watered', remind_at: carePrompt.remind_at });
    const { category: _category, ...withoutCategory } = carePrompt;
    const fromNotification = payloadFromNotification(notification({ data: withoutCategory, categoryIdentifier: 'CARE_PROMPT_REMIND' }));
    expect(fromNotification).toMatchObject({ category: 'CARE_PROMPT_REMIND', care_kind: 'watered' });
  });

  it('treats an unknown category as a plain message and an unknown care kind as missing', () => {
    expect(parsePushPayload({ ...carePrompt, category: 'OTHER' })?.category).toBe('MESSAGE');
    expect(parsePushPayload({ ...carePrompt, care_kind: 'sung_to' })?.care_kind).toBeNull();
    expect(parsePushPayload({ ...carePrompt, remind_at: 'tonight' })?.remind_at).toBeNull();
  });

  it('coerces a message id sent as text and rejects payloads without a message', () => {
    expect(parsePushPayload({ ...carePrompt, message_id: '42' })?.message_id).toBe(42);
    expect(parsePushPayload({ ...carePrompt, message_id: 0 })).toBeNull();
    expect(parsePushPayload({ title: 'Sparks' })).toBeNull();
    expect(parsePushPayload('not json')).toBeNull();
    expect(parsePushPayload(null)).toBeNull();
  });

  it('finds the custom keys of a local notification in its data', () => {
    const payload = payloadFromNotification(notification({ data: carePrompt, categoryIdentifier: 'CARE_PROMPT' }));
    expect(payload?.care_kind).toBe('watered');
  });

  it('finds the custom keys of a raw APNs push in the trigger payload and takes the text from the alert', () => {
    const { title: _title, body: _body, category: _category, ...custom } = carePrompt;
    const payload = payloadFromNotification(
      notification(
        { title: 'Sparks', body: 'Water me today?', categoryIdentifier: 'CARE_PROMPT' },
        { type: 'push', payload: { aps: {}, ...custom } },
      ),
    );
    expect(payload).toMatchObject({ title: 'Sparks', body: 'Water me today?', category: 'CARE_PROMPT', message_id: 130 });
  });

  it('returns null for a notification that is not from the agent', () => {
    expect(payloadFromNotification(notification({ data: { foo: 'bar' } }))).toBeNull();
    expect(payloadFromNotification(notification({}, { type: 'timeInterval' }))).toBeNull();
  });

  it('truncates long bodies to the contract limit with an ellipsis', () => {
    const long = 'a'.repeat(400);
    expect(truncateBody(long)).toHaveLength(PUSH_BODY_LIMIT);
    expect(truncateBody(long).endsWith('...')).toBe(true);
    expect(truncateBody('short')).toBe('short');
  });

  it('builds the contract payload from a chat message', () => {
    const prompt = parseChatMessage({
      id: 7, plant_id: PLANT, role: 'plant', content: 'Thirsty', created_at: '2026-12-08T06:10:00+00:00',
      kind: 'care_prompt', trigger: 'mood_change',
      payload: {
        care_kind: 'watered', title: 'Water me today?', body: 'One glass',
        actions: [{ id: 'log_care', label: 'I watered you' }, { id: 'remind', label: 'Remind me at 18:00', remind_at: carePrompt.remind_at }],
      },
    });
    expect(isAgentMessage(prompt)).toBe(true);
    expect(payloadForMessage(prompt, 'Sparks')).toEqual({
      title: 'Sparks', body: 'Thirsty', plant_id: PLANT, message_id: 7, trigger: 'mood_change',
      category: 'CARE_PROMPT_REMIND', care_kind: 'watered', remind_at: carePrompt.remind_at,
    });
    const noRemind = parseChatMessage({
      id: 9, plant_id: PLANT, role: 'plant', content: 'Thirsty', created_at: '2026-12-08T06:10:00+00:00',
      kind: 'care_prompt', trigger: 'mood_change',
      payload: { care_kind: 'watered', title: 'Water me today?', body: 'One glass', actions: [{ id: 'log_care', label: 'I watered you' }] },
    });
    expect(payloadForMessage(noRemind, 'Sparks')).toMatchObject({ category: 'CARE_PROMPT', care_kind: 'watered', remind_at: null });
    const text = parseChatMessage({ id: 8, plant_id: PLANT, role: 'plant', content: 'Hi', created_at: '2026-12-08T06:10:00+00:00', kind: 'text', payload: {} });
    expect(payloadForMessage(text, 'Sparks')).toMatchObject({ category: 'MESSAGE', care_kind: null, remind_at: null });
  });
});
