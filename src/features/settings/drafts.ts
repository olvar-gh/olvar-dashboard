import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

const drafts = new Map<string, unknown>();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function clearDrafts() {
  if (drafts.size === 0) return;
  drafts.clear();
  emit();
}

export function useDraft<T>(key: string, keep: boolean, initial: T): [T, (value: T) => void, () => T] {
  const [local, setLocal] = useState<T>(initial);
  const latest = useRef(initial);
  const stored = useSyncExternalStore(
    subscribe,
    () => drafts.get(key),
    () => drafts.get(key),
  );
  const setStored = useCallback(
    (value: T) => {
      if (value === initial) drafts.delete(key);
      else drafts.set(key, value);
      emit();
    },
    [key, initial],
  );
  const setLocalLatest = useCallback((value: T) => {
    latest.current = value;
    setLocal(value);
  }, []);
  const getStored = useCallback(() => (drafts.has(key) ? (drafts.get(key) as T) : initial), [key, initial]);
  const getLocal = useCallback(() => latest.current, []);
  if (!keep) return [local, setLocalLatest, getLocal];
  return [(drafts.has(key) ? (stored as T) : initial), setStored, getStored];
}

const saving = new Set<string>();

export function isSaving(form: string): boolean {
  return saving.has(form);
}

export function useSaving(form: string): [boolean, <R>(run: () => Promise<R>) => Promise<R>] {
  const busy = useSyncExternalStore(
    subscribe,
    () => saving.has(form),
    () => saving.has(form),
  );
  const track = useCallback(
    async <R,>(run: () => Promise<R>) => {
      saving.add(form);
      emit();
      try {
        return await run();
      } finally {
        saving.delete(form);
        emit();
      }
    },
    [form],
  );
  return [busy, track];
}

export function isSettingsPath(pathname: string): boolean {
  return /^\/(settings|calibrate)(\/|$)/.test(pathname);
}

export function useDraftScope() {
  useEffect(
    () => () => {
      setTimeout(() => {
        const pathname = (globalThis as { location?: { pathname?: string } }).location?.pathname;
        if (pathname === undefined || !isSettingsPath(pathname)) clearDrafts();
      }, 0);
    },
    [],
  );
}
