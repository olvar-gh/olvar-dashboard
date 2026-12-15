import type { CareLogInput, ReminderInput } from '@/data';

import type { ResponseIntent } from './actions';

export type IntentOutcome = 'opened' | 'done' | 'failed';

export type IntentDeps = {
  logCare: (input: Omit<CareLogInput, 'idempotency_key'>) => Promise<unknown>;
  createReminder: (input: Omit<ReminderInput, 'idempotency_key'>) => Promise<unknown>;
  openConversation: (messageId: number | null) => void;
};

export async function performIntent(intent: ResponseIntent, deps: IntentDeps): Promise<IntentOutcome> {
  deps.openConversation(intent.messageId);
  try {
    switch (intent.type) {
      case 'log_care':
        await deps.logCare({ kinds: [intent.kind], source: 'notification', source_message_id: intent.messageId });
        return 'done';
      case 'remind':
        await deps.createReminder({ remind_at: intent.remindAt, source_message_id: intent.messageId, kind: intent.kind });
        return 'done';
      default:
        return 'opened';
    }
  } catch {
    return 'failed';
  }
}
