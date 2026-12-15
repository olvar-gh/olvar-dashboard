import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { usePathname } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { haptic } from '@/components/motion';
import { hrefs } from '@/components/shell';
import {
  DataError, keys, useAgentSettings, useDataSource, useChatHistory, useCreateReminder, useLogCare, useNow, usePlant, useReminders,
  useSendChat, type ChatError, type ChatMessageRow, type Suggestion,
} from '@/data';
import { formatTime } from '@/domain/format';
import { useAgentPlant, usePanel, type PanelName } from '@/features/shell';
import { motion } from '@/theme';

import {
  ANSWER_TIMEOUT_MS, answerOverdue, canRetry, careErrorText, latestSuggestions, MAX_MESSAGE_CHARS, messageLimitText, OFFLINE_RETRY_TEXT, OFFLINE_TEXT,
  optimisticVisible, rateLimitText, sendErrorText, storedRowOf, unansweredQuestion,
} from './model';
import { useCheckingOpenedMessage, useLoggedCareScroll, useResolvingTarget } from './messageScroll';
import { useRetryKeys } from './retryKeys';
import { isOffline } from './network';
import { buildTimeline, type CarePromptView } from './timeline';
import { useAppActive, useUnreadDivider } from './useUnreadDivider';

type FailedSend = { id: number; text: string; lastIdAtSend: number; error: ChatError; retryOf?: number };

export type CardOverride =
  | { state: 'logging' | 'logged'; at: string }
  | { state: 'reminding'; at: string }
  | { state: 'error'; message: string };

const SUCCESS_HAPTIC_MS = 250;

const panelForAction: Record<Exclude<Suggestion['action'], 'send'>, PanelName> = {
  open_care: 'care',
  open_mood: 'mood',
  open_log_care: 'log-care',
};

export function useDelayedFlag(value: boolean, delayMs: number): boolean {
  const [shown, setShown] = useState(false);
  if (!value && shown) setShown(false);
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => setShown(true), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return value && shown;
}

export function useCountdown() {
  const [state, setState] = useState<{ until: number; left: number } | null>(null);
  const until = state?.until;
  useEffect(() => {
    if (until == null) return;
    const timer = setInterval(() => {
      const left = (until - Date.now()) / 1000;
      setState(left > 0 ? { until, left } : null);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  const start = useCallback((seconds: number) => setState({ until: Date.now() + seconds * 1000, left: seconds }), []);
  return { secondsLeft: state?.left ?? 0, start };
}

export function useConversation({ atEnd }: { atEnd: boolean }) {
  const plant = usePlant().data;
  const { name, mood, moodKey } = useAgentPlant();
  const timeZone = plant?.timezone ?? 'UTC';
  const plantId = plant?.id ?? '';
  const panel = usePanel();
  const heldForPanel = useLoggedCareScroll(panel.current != null);
  const history = useChatHistory();
  const resolvingTarget = useResolvingTarget();
  const checkingCards = useCheckingOpenedMessage();
  const send = useSendChat();
  const logCare = useLogCare();
  const createReminder = useCreateReminder();
  const reminders = useReminders().data;
  const checkInMode = useAgentSettings().data?.check_in_mode;
  const qc = useQueryClient();
  const source = useDataSource();

  const [draft, setDraft] = useState('');
  const [lastIdAtSend, setLastIdAtSend] = useState(0);
  const [failures, setFailures] = useState<FailedSend[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [cards, setCards] = useState<Record<number, CardOverride>>({});
  const failureId = useRef(0);
  const checking = useRef(false);
  const cardKeys = useRetryKeys();

  const all = history.messages;
  const loaded = all !== undefined;
  const ready = loaded && !(resolvingTarget && all.length === 0);
  const messages = useMemo(() => (all ?? []).filter((message) => !heldForPanel.has(message.id)), [all, heldForPanel]);
  const lastQuestion = unansweredQuestion(messages);
  const answerDueAt = lastQuestion ? new Date(Date.parse(lastQuestion.created_at) + ANSWER_TIMEOUT_MS) : null;
  const now = useNow(15_000, answerDueAt);
  const { secondsLeft, start: startCountdown } = useCountdown();
  const rateLimited = secondsLeft > 0;

  const lastMessageId = messages.at(-1)?.id ?? null;
  const onConversation = usePathname() === hrefs.home && panel.current == null;
  const appActive = useAppActive();
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = history;
  const loadOlderForUnread = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);
  const unread = useUnreadDivider({
    ready,
    atEnd,
    visible: onConversation && appActive,
    lastMessageId,
    oldestMessageId: messages[0]?.id ?? null,
    hasOlder: !!hasNextPage,
    loadOlder: loadOlderForUnread,
  });

  const cachedRows = useCallback(() => {
    const pages = qc.getQueryData<InfiniteData<ChatMessageRow[]>>(keys.chat(plantId))?.pages.flat() ?? [];
    return [...pages, ...(qc.getQueryData<ChatMessageRow[]>(keys.chatLive(plantId)) ?? [])];
  }, [qc, plantId]);

  const deliver = useCallback(
    async (text: string, { fromDraft = false, retryOf }: { fromDraft?: boolean; retryOf?: number } = {}) => {
      const message = text.trim();
      if (!ready || !message || message.length > MAX_MESSAGE_CHARS || send.isPending || rateLimited || checking.current) return false;
      checking.current = true;
      let offline: boolean;
      try {
        offline = await isOffline();
      } finally {
        checking.current = false;
      }
      if (offline) {
        setNotice(fromDraft ? OFFLINE_TEXT : OFFLINE_RETRY_TEXT);
        return false;
      }
      const rows = cachedRows();
      if (retryOf != null && rows.some((m) => m.reply_to === retryOf)) return false;
      setNotice(null);
      const lastId = Math.max(0, ...rows.map((m) => m.id));
      setLastIdAtSend(lastId);
      send.mutate(message, {
        onError: (error: ChatError) => {
          if (error.kind === 'rate_limited') {
            startCountdown(error.retryAfterS ?? 60);
            if (retryOf == null) setDraft((d) => d || message);
          } else {
            setFailures((f) => [...f, { id: ++failureId.current, text: message, lastIdAtSend: lastId, error, retryOf }]);
            if (error.kind === 'failed') void history.refetch();
          }
          send.reset();
        },
      });
      if (fromDraft) setDraft((d) => (d === text ? '' : d));
      return true;
    },
    [cachedRows, startCountdown, history, rateLimited, ready, send],
  );

  const submit = useCallback((text: string) => deliver(text), [deliver]);
  const sendDraft = useCallback(() => deliver(draft, { fromDraft: true }), [deliver, draft]);

  const retryFailed = (id: number) => {
    const failure = failures.find((f) => f.id === id);
    if (!failure) return;
    void submit(failure.text).then((sent) => {
      if (sent) setFailures((f) => f.filter((x) => x.id !== id));
    });
  };
  const dismissFailed = (id: number) => setFailures((f) => f.filter((x) => x.id !== id));

  const pendingText = send.isPending ? send.variables : undefined;
  const pending = pendingText != null && optimisticVisible(messages, pendingText, lastIdAtSend) ? pendingText : null;
  const failed = failures
    .filter((f) => f.retryOf == null && optimisticVisible(messages, f.text, f.lastIdAtSend))
    .map((f) => ({ id: f.id, text: f.text, error: sendErrorText(name, f.error), retry: canRetry(f.error) }));
  const failure = lastQuestion
    ? failures.findLast((f) => f.retryOf === lastQuestion.id || storedRowOf(messages, f.text, f.lastIdAtSend)?.id === lastQuestion.id)
    : undefined;
  const unanswered =
    lastQuestion && !send.isPending && (failure || answerOverdue(lastQuestion, now))
      ? { id: lastQuestion.id, error: failure ? sendErrorText(name, failure.error) : `${name} couldn't answer this one.` }
      : null;
  const retryUnanswered = () => {
    if (!unanswered || !lastQuestion) return;
    const { id } = unanswered;
    void deliver(lastQuestion.content, { retryOf: id }).then((sent) => {
      if (sent) setFailures((f) => f.filter((x) => x.retryOf !== id && storedRowOf(messages, x.text, x.lastIdAtSend)?.id !== id));
    });
  };

  const setCard = (id: number, override: CardOverride | null) =>
    setCards((all) => {
      const next = { ...all };
      if (override) next[id] = override;
      else delete next[id];
      return next;
    });

  const logFromCard = (messageId: number, card: CarePromptView) => {
    if (checkingCards) return;
    const at = (source.fixedNow ?? new Date()).toISOString();
    setCard(messageId, { state: 'logged', at });
    const timer = setTimeout(() => haptic('success'), SUCCESS_HAPTIC_MS);
    const action = `log:${messageId}`;
    logCare
      .mutateAsync({ kinds: [card.careKind], source: 'chat', source_message_id: messageId, idempotency_key: cardKeys.keyFor(action) })
      .then(() => {
        cardKeys.settle(action);
        setCard(messageId, null);
      })
      .catch((error: unknown) => {
        clearTimeout(timer);
        haptic('error');
        setCard(messageId, { state: 'error', message: careErrorText(error instanceof DataError && error.code === 'offline') });
      });
  };

  const remindFromCard = (messageId: number, card: CarePromptView) => {
    if (!card.remind || checkingCards) return;
    setCard(messageId, { state: 'reminding', at: card.remind.remindAt });
    const action = `remind:${messageId}:${card.remind.remindAt}`;
    createReminder
      .mutateAsync({
        remind_at: card.remind.remindAt, source_message_id: messageId, kind: card.careKind, idempotency_key: cardKeys.keyFor(action),
      })
      .then(() => {
        cardKeys.settle(action);
        haptic('success');
        setCard(messageId, null);
      })
      .catch((error: unknown) => {
        haptic('error');
        setCard(messageId, { state: 'error', message: careErrorText(error instanceof DataError && error.code === 'offline') });
      });
  };

  const pressSuggestion = (suggestion: Suggestion) => {
    if (suggestion.action === 'send') void submit(suggestion.label);
    else panel.open(panelForAction[suggestion.action]);
  };

  const timeline = useMemo(
    () =>
      buildTimeline(messages, {
        timeZone,
        now,
        unread: unread.divider,
        currentMood: moodKey,
        offlineSince: mood?.based_on_reading_at ?? mood?.since ?? null,
        reminders: reminders ?? [],
      }),
    [messages, timeZone, now, unread.divider, moodKey, mood?.based_on_reading_at, mood?.since, reminders],
  );

  const awaiting = send.isPending || logCare.isPending;
  const typing = useDelayedFlag(awaiting, motion.delay.typingShow);
  const suggestions = awaiting || pending ? null : latestSuggestions(messages);

  return {
    name,
    plant,
    timeZone,
    moodKey,
    checkInMode,
    history,
    loaded,
    ready,
    checkingCards,
    messages,
    timeline,
    unread,
    draft,
    setDraft,
    submit,
    sendDraft,
    sending: send.isPending,
    canSend: ready && draft.trim().length > 0 && draft.trim().length <= MAX_MESSAGE_CHARS && !send.isPending && !rateLimited,
    pending,
    failed,
    retryFailed,
    dismissFailed,
    unanswered,
    retryUnanswered,
    notice,
    dismissNotice: () => setNotice(null),
    rateLimit: rateLimited ? rateLimitText(name, secondsLeft) : null,
    limit: messageLimitText(draft.trim().length),
    maxLength: MAX_MESSAGE_CHARS,
    typing,
    suggestions,
    pressSuggestion,
    cards,
    logFromCard,
    remindFromCard,
    formatTime: (at: string) => formatTime(at, timeZone),
    openLogCare: (anchor?: Parameters<typeof panel.open>[1]) => panel.open('log-care', anchor),
  };
}

export type ConversationModel = ReturnType<typeof useConversation>;
