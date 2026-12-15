import { ChatError, parseChatMessage, type ChatMessageRow } from '@/data';

import {
  answerOverdue, emptyBody, emptyTitle, formatCountdown, isSendKey, latestSuggestions, optimisticVisible, rateLimitText, sendErrorText,
  starterChips, unansweredQuestion,
} from '../model';

function row(id: number, role: string, content: string, extra: Record<string, unknown> = {}): ChatMessageRow {
  return parseChatMessage({
    id, role, content, plant_id: 'p', created_at: '2025-12-08T09:00:00Z', kind: 'text', payload: {},
    trigger: role === 'plant' ? 'reply' : null, ...extra,
  });
}

const suggestions = [
  { label: 'When do I need water?', action: 'send' },
  { label: 'Show my care history', action: 'open_care' },
];

describe('conversation model', () => {
  it('finds the newest question that has no stored answer', () => {
    expect(unansweredQuestion([row(1, 'user', 'a'), row(2, 'plant', 'b', { reply_to: 1 }), row(3, 'user', 'c')])?.id).toBe(3);
    expect(unansweredQuestion([row(1, 'user', 'a'), row(2, 'plant', 'b', { reply_to: 1 })])).toBeNull();
    expect(unansweredQuestion([])).toBeNull();
  });

  it('keeps offering Ask again when only an unrelated proactive message followed the question', () => {
    const checkIn = row(2, 'plant', 'I am thirsty', { trigger: 'mood_change' });
    expect(unansweredQuestion([row(1, 'user', 'Morning!'), checkIn])?.id).toBe(1);
    expect(unansweredQuestion([row(1, 'user', 'Morning!'), checkIn, row(3, 'plant', 'Morning to you', { reply_to: 1 })])).toBeNull();
  });

  it('offers Ask again from one minute after a question until it is two hours old', () => {
    const question = { created_at: '2025-12-08T09:00:00Z' };
    expect(answerOverdue(question, new Date('2025-12-08T09:00:59Z'))).toBe(false);
    expect(answerOverdue(question, new Date('2025-12-08T09:01:00Z'))).toBe(true);
    expect(answerOverdue(question, new Date('2025-12-08T10:30:00Z'))).toBe(true);
    expect(answerOverdue(question, new Date('2025-12-08T11:00:00Z'))).toBe(false);
  });

  it('never treats a logged care card as a question', () => {
    const logged = row(2, 'user', 'Logged: watered', {
      kind: 'care_logged', payload: { kinds: ['watered'], occurred_at: '2025-12-08T09:05:00Z', event_ids: [1], source_message_id: 1 },
    });
    expect(unansweredQuestion([row(1, 'plant', 'Water me?'), logged])).toBeNull();
  });

  it('drops the optimistic bubble once the stored user row arrives', () => {
    const before = [row(1, 'user', 'Hi'), row(2, 'plant', 'Hello', { reply_to: 1 })];
    expect(optimisticVisible(before, 'Hi', 2)).toBe(true);
    expect(optimisticVisible([...before, row(3, 'user', 'Hi')], 'Hi', 2)).toBe(false);
  });

  it('sends on Enter and keeps Shift+Enter and IME composition for new lines', () => {
    expect(isSendKey({ key: 'Enter' })).toBe(true);
    expect(isSendKey({ key: 'Enter', shiftKey: true })).toBe(false);
    expect(isSendKey({ key: 'Enter', isComposing: true })).toBe(false);
    expect(isSendKey({ key: 'Enter', keyCode: 229 })).toBe(false);
    expect(isSendKey({ key: 'a' })).toBe(false);
  });

  it('counts down the rate limit with the plant name', () => {
    expect(formatCountdown(155)).toBe('2:35');
    expect(formatCountdown(0.2)).toBe('0:01');
    expect(rateLimitText('Fern', 9)).toBe(
      'Fern needs a breather and answers up to 10 messages every 5 minutes and 200 a day. You can ask again in 0:09.',
    );
  });

  it('describes send failures by kind', () => {
    expect(sendErrorText('Fern', new ChatError('failed', 'x'))).toBe("Couldn't reach Fern. Check your connection and try again.");
    expect(sendErrorText('Fern', new ChatError('invalid_message', 'x'))).toBe('Messages can be 1 to 1,000 characters.');
  });

  it('offers the quick replies of the latest plant message only while it is the last word', () => {
    const reply = row(2, 'plant', 'Thanks!', { payload: { suggestions } });
    expect(latestSuggestions([row(1, 'user', 'Hi'), reply])).toEqual({ messageId: 2, items: suggestions });
    expect(latestSuggestions([reply, row(3, 'user', 'Ok')])).toBeNull();
    expect(latestSuggestions([row(1, 'plant', 'Hi')])).toBeNull();
  });

  it('keeps the quick replies of a thank-you after the event row', () => {
    const thanks = row(3, 'plant', 'Thank you!', { trigger: 'care_thanks', payload: { suggestions } });
    const event = row(4, 'event', 'Watered, 18:05', {
      kind: 'event', payload: { label: 'Watered, 18:05', kinds: ['watered'], occurred_at: '2025-12-08T09:05:00Z' },
    });
    expect(latestSuggestions([thanks, event])?.messageId).toBe(3);
  });

  it('writes the empty state true to the check-in setting', () => {
    expect(emptyTitle('Sparks')).toBe('Say hi to Sparks');
    expect(emptyBody('morning_evening')).toBe("No messages yet. I'll check in tomorrow morning. Until then, ask me anything.");
    expect(emptyBody('changes_only')).toBe("No messages yet. I'll message you when something changes. Until then, ask me anything.");
    expect(starterChips('Sparks').map((c) => c.label)).toEqual(['Hi Sparks!', 'How are you feeling?', 'What do you need?']);
  });
});
