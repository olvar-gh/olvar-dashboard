import { useMutationState } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentRef } from 'react';
import type { View } from 'react-native';

import { keys, usePlant, type CareLogInput, type CareLogResult } from '@/data';

export type ScrollRequestOptions = { refresh?: boolean };

type ScrollRequest = { messageId: number; refresh: boolean };

type ScrollListener = (messageId: number, options: { refresh: boolean }) => void;

const listeners = new Set<ScrollListener>();
const pendingObservers = new Set<() => void>();
let pendingRequest: ScrollRequest | null = null;

type Resolution = { messageId: number; checking: boolean };

let resolution: Resolution | null = null;
const resolvingObservers = new Set<() => void>();

function setResolution(next: Resolution | null): void {
  if (resolution?.messageId === next?.messageId && resolution?.checking === next?.checking) return;
  resolution = next;
  resolvingObservers.forEach((notify) => notify());
}

function markChecked(): void {
  if (resolution?.checking) setResolution({ ...resolution, checking: false });
}

function observeResolving(notify: () => void): () => void {
  resolvingObservers.add(notify);
  return () => {
    resolvingObservers.delete(notify);
  };
}

export function useResolvingTarget(): boolean {
  return useSyncExternalStore(observeResolving, () => resolution != null, () => false);
}

export function useCheckingOpenedMessage(): boolean {
  return useSyncExternalStore(observeResolving, () => resolution?.checking === true, () => false);
}

export function requestScrollToMessage(messageId: number, { refresh = true }: ScrollRequestOptions = {}): void {
  const request = { messageId, refresh };
  setResolution({ messageId, checking: refresh });
  if (listeners.size === 0) {
    pendingRequest = request;
    pendingObservers.forEach((notify) => notify());
    return;
  }
  listeners.forEach((listener) => listener(messageId, { refresh }));
}

export function useMessageVisit(linked: boolean): boolean {
  const [requested, setRequested] = useState(() => linked || pendingRequest != null);
  useLayoutEffect(() => {
    if (requested) return;
    const notify = () => setRequested(true);
    if (linked || pendingRequest != null) notify();
    pendingObservers.add(notify);
    return () => {
      pendingObservers.delete(notify);
    };
  }, [linked, requested]);
  return requested || linked;
}

export function subscribeScrollRequests(listener: ScrollListener): () => void {
  listeners.add(listener);
  if (pendingRequest != null) {
    const request = pendingRequest;
    pendingRequest = null;
    listener(request.messageId, { refresh: request.refresh });
  }
  return () => {
    listeners.delete(listener);
  };
}

export function messageAnchorId(messageId: number): string {
  return `conversation-message-${messageId}`;
}

export type LoggedCare = { submittedAt: number; variables: CareLogInput | undefined; data: CareLogResult | undefined };

function isQuickAction(log: LoggedCare): boolean {
  return log.variables?.source_message_id == null;
}

export function eventMessageId(result: CareLogResult | undefined): number | null {
  return result?.messages.find((message) => message.role === 'event')?.id ?? null;
}

export function newestSubmittedAt(logs: readonly LoggedCare[]): number {
  return logs.reduce((newest, log) => Math.max(newest, log.submittedAt), 0);
}

export function pendingLogScroll(logs: readonly LoggedCare[], handledAt: number): { submittedAt: number; messageId: number } | null {
  const newest = logs.filter(isQuickAction).reduce<LoggedCare | null>(
    (best, log) => (!best || log.submittedAt > best.submittedAt ? log : best),
    null,
  );
  if (!newest || newest.submittedAt <= handledAt) return null;
  const messageId = eventMessageId(newest.data);
  return messageId == null ? null : { submittedAt: newest.submittedAt, messageId };
}

const NOTHING_HELD: ReadonlySet<number> = new Set();

export function heldLogMessages(logs: readonly LoggedCare[], handledAt: number): ReadonlySet<number> {
  const ids = logs
    .filter((log) => isQuickAction(log) && log.submittedAt > handledAt)
    .flatMap((log) => log.data?.messages.map((message) => message.id) ?? []);
  return ids.length ? new Set(ids) : NOTHING_HELD;
}

export function useLoggedCareScroll(panelOpen: boolean): ReadonlySet<number> {
  const plantId = usePlant().data?.id ?? '';
  const logs = useMutationState({
    filters: { mutationKey: keys.logCare(plantId), status: 'success' },
    select: (mutation): LoggedCare => ({
      submittedAt: mutation.state.submittedAt,
      variables: mutation.state.variables as CareLogInput | undefined,
      data: mutation.state.data as CareLogResult | undefined,
    }),
  });
  const handledAt = useRef(newestSubmittedAt(logs));

  useEffect(() => {
    if (panelOpen) return;
    const next = pendingLogScroll(logs, handledAt.current);
    if (!next) return;
    handledAt.current = next.submittedAt;
    requestScrollToMessage(next.messageId, { refresh: false });
  }, [panelOpen, logs]);

  const [releasedAt, setReleasedAt] = useState(() => newestSubmittedAt(logs));
  const newest = newestSubmittedAt(logs);
  if (!panelOpen && newest > releasedAt) setReleasedAt(newest);
  const heldKey = panelOpen ? [...heldLogMessages(logs, releasedAt)].join(',') : '';
  return useMemo(() => (heldKey ? new Set(heldKey.split(',').map(Number)) : NOTHING_HELD), [heldKey]);
}

type AnchorNode = ComponentRef<typeof View>;

export type MessageAnchors = {
  ref: (messageId: number) => (node: AnchorNode | null) => void;
  get: (messageId: number) => AnchorNode | undefined;
};

export function useMessageAnchors(): MessageAnchors {
  const [anchors] = useState(() => {
    const nodes = new Map<number, AnchorNode>();
    return {
      ref: (messageId: number) => (node: AnchorNode | null) => {
        if (node) nodes.set(messageId, node);
        else nodes.delete(messageId);
      },
      get: (messageId: number) => nodes.get(messageId),
    };
  });
  return anchors;
}

export const RETRY_MS = 50;
export const MAX_LAYOUT_ATTEMPTS = 20;
export const MAX_RESOLVE_STEPS = 8;

type ScrollTargetOptions = {
  ready: boolean;
  messageIds: readonly number[];
  hasOlder: boolean;
  loadingOlder: boolean;
  loadOlder: () => Promise<unknown>;
  refreshLatest: () => Promise<unknown>;
  scrollTo: (messageId: number) => boolean;
  onRequest?: (messageId: number) => void;
  onUnresolved: () => void;
};

export type TargetStep = 'scroll' | 'refresh' | 'older' | 'wait' | 'give-up';

export function nextTargetStep(input: {
  target: number;
  messageIds: readonly number[];
  refreshed: boolean;
  mustRefresh?: boolean;
  hasOlder: boolean;
  loadingOlder: boolean;
  steps: number;
}): TargetStep {
  const { target, messageIds, refreshed, mustRefresh = false, hasOlder, loadingOlder, steps } = input;
  if (mustRefresh && !refreshed) return loadingOlder ? 'wait' : 'refresh';
  if (messageIds.includes(target)) return 'scroll';
  if (loadingOlder) return 'wait';
  if (steps >= MAX_RESOLVE_STEPS) return 'give-up';
  const oldest = messageIds[0];
  if (oldest != null && target < oldest && hasOlder) return 'older';
  return refreshed ? 'give-up' : 'refresh';
}

type Resolving = { request: number; target: number; mustRefresh: boolean; refreshed: boolean; busy: boolean; steps: number };

export function useMessageScrollTarget({
  ready, messageIds, hasOlder, loadingOlder, loadOlder, refreshLatest, scrollTo, onRequest, onUnresolved,
}: ScrollTargetOptions) {
  const [state, setState] = useState<Resolving | null>(null);
  const requests = useRef(0);
  const callbacks = useRef({ scrollTo, onRequest, onUnresolved, refreshLatest, loadOlder });
  useEffect(() => {
    callbacks.current = { scrollTo, onRequest, onUnresolved, refreshLatest, loadOlder };
  });

  useEffect(
    () =>
      subscribeScrollRequests((messageId, { refresh }) => {
        callbacks.current.onRequest?.(messageId);
        setState({ request: ++requests.current, target: messageId, mustRefresh: refresh, refreshed: false, busy: false, steps: 0 });
      }),
    [],
  );

  const hadTarget = useRef(false);
  useEffect(() => {
    if (state) {
      hadTarget.current = true;
      if (state.refreshed) markChecked();
      return;
    }
    if (!hadTarget.current) return;
    hadTarget.current = false;
    setResolution(null);
  }, [state]);
  useEffect(
    () => () => {
      if (hadTarget.current) setResolution(null);
    },
    [],
  );

  const step =
    state && ready && !state.busy
      ? nextTargetStep({
        target: state.target, messageIds, refreshed: state.refreshed, mustRefresh: state.mustRefresh, hasOlder, loadingOlder, steps: state.steps,
      })
      : null;

  useEffect(() => {
    if (state == null || (step !== 'give-up' && step !== 'refresh' && step !== 'older')) return;
    const { request } = state;
    const update = (patch: Partial<Resolving> | null) =>
      setState((now) => (now?.request !== request ? now : patch ? { ...now, ...patch } : null));
    if (step === 'give-up') {
      update(null);
      callbacks.current.onUnresolved();
      return;
    }
    update({ busy: true, steps: state.steps + 1 });
    const load = step === 'refresh' ? callbacks.current.refreshLatest : callbacks.current.loadOlder;
    void load()
      .catch(() => undefined)
      .finally(() => update(step === 'refresh' ? { busy: false, refreshed: true } : { busy: false }));
  }, [state, step]);

  const placing = step === 'scroll' && state ? state.request : null;
  const placingTarget = step === 'scroll' && state ? state.target : null;
  useEffect(() => {
    if (placing == null || placingTarget == null) return;
    const target = placingTarget;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (placed: boolean) => {
      setState((now) => (now?.request === placing ? null : now));
      if (!placed) callbacks.current.onUnresolved();
    };
    const attempt = () => {
      attempts++;
      if (callbacks.current.scrollTo(target)) return finish(true);
      if (attempts >= MAX_LAYOUT_ATTEMPTS) return finish(false);
      timer = setTimeout(attempt, RETRY_MS);
    };
    timer = setTimeout(attempt, 0);
    return () => clearTimeout(timer);
  }, [placing, placingTarget]);

  return state?.target ?? null;
}
