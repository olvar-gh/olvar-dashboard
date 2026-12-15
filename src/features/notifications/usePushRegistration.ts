import { useCallback, useEffect, useRef } from 'react';

import { useRegisterPush, useSignOut, useUnregisterPush, type PushRegistration } from '@/data';

import { usePermissionStore } from './permission';
import {
  currentRegistration, forgetRegistration, permissionStore, pushConfigured, registeredPushToken, rememberRegistration,
} from './system';

export const UNREGISTER_TIMEOUT_MS = 3000;

const registrations = { inflight: new Set<Promise<unknown>>(), signingOut: false };

function track<T>(promise: Promise<T>): Promise<T> {
  registrations.inflight.add(promise);
  const done = () => registrations.inflight.delete(promise);
  promise.then(done, done);
  return promise;
}

export function useRegisterDevice() {
  const register = useRegisterPush();
  const mutate = useRef(register.mutateAsync);
  useEffect(() => {
    mutate.current = register.mutateAsync;
  });
  return useCallback(async (registration: PushRegistration | null) => {
    if (!registration || registrations.signingOut) return false;
    try {
      await track(mutate.current(registration));
      rememberRegistration(registration);
      return true;
    } catch {
      return false;
    }
  }, []);
}

export function usePushRegistration(): void {
  const state = usePermissionStore(permissionStore);
  const registerDevice = useRegisterDevice();
  useEffect(() => {
    if (state !== 'granted' || !pushConfigured()) return;
    let cancelled = false;
    void currentRegistration().then((registration) => {
      if (!cancelled) void registerDevice(registration);
    });
    return () => {
      cancelled = true;
    };
  }, [state, registerDevice]);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(undefined), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function useSignOutWithPush() {
  const signOut = useSignOut();
  const unregister = useUnregisterPush();
  const unregisterRef = useRef(unregister.mutateAsync);
  const signOutRef = useRef(signOut.mutateAsync);
  useEffect(() => {
    unregisterRef.current = unregister.mutateAsync;
    signOutRef.current = signOut.mutateAsync;
  });
  const mutateAsync = useCallback(async () => {
    registrations.signingOut = true;
    try {
      await withTimeout(Promise.allSettled([...registrations.inflight]), UNREGISTER_TIMEOUT_MS);
      const token = await withTimeout(registeredPushToken(), UNREGISTER_TIMEOUT_MS).catch(() => null);
      if (token) await withTimeout(unregisterRef.current(token), UNREGISTER_TIMEOUT_MS).catch(() => undefined);
      await forgetRegistration();
      return await signOutRef.current();
    } finally {
      registrations.signingOut = false;
    }
  }, []);
  const mutate = useCallback(() => {
    void mutateAsync().catch(() => undefined);
  }, [mutateAsync]);
  return { mutateAsync, mutate, isPending: signOut.isPending || unregister.isPending };
}
