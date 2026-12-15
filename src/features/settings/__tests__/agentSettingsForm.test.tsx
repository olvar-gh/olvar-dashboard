import { QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DataError, DataProvider, useAgentSettings } from '@/data';
import { createFixtureSource } from '@/data/source/fixtures';

import { useAgentSettingsForm } from '../useAgentSettingsForm';

function useBoth() {
  return { form: useAgentSettingsForm(), cached: useAgentSettings().data };
}

function gate<T>() {
  let release!: (value: T) => void;
  let fail!: (error: unknown) => void;
  const promise = new Promise<T>((resolve, reject) => {
    release = resolve;
    fail = reject;
  });
  return { promise, release, fail };
}

const cleanups: (() => void)[] = [];

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
});

async function setup() {
  const source = createFixtureSource({ days: 2 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <DataProvider source={source} queryClient={queryClient}>
      {children}
    </DataProvider>
  );
  const rendered = await renderHook(useBoth, { wrapper });
  cleanups.push(() => {
    source.stop();
    queryClient.clear();
  });
  await waitFor(() => expect(rendered.result.current.cached).toBeDefined());
  return { ...rendered, source };
}

it('shows a new check-in mode before the server answers, then keeps the saved row', async () => {
  const { result, source } = await setup();
  const real = source.updateAgentSettings.bind(source);
  const pending = gate<void>();
  source.updateAgentSettings = jest.fn(async (...args: Parameters<typeof real>) => {
    await pending.promise;
    return real(...args);
  });
  let saved!: Promise<boolean>;
  await act(async () => {
    saved = result.current.form.setMode('three_daily');
  });
  await waitFor(() => expect(result.current.cached?.check_in_mode).toBe('three_daily'));
  await act(async () => pending.release());
  await expect(saved).resolves.toBe(true);
  expect((await source.getAgentSettings('p')).check_in_mode).toBe('three_daily');
  expect(result.current.form.error).toBeNull();
});

it('rolls a failed save back and explains it', async () => {
  const { result, source } = await setup();
  const pending = gate<never>();
  source.updateAgentSettings = jest.fn(() => pending.promise);
  let saved!: Promise<boolean>;
  await act(async () => {
    saved = result.current.form.setNotify('notify_care', false);
  });
  await waitFor(() => expect(result.current.cached?.notify_care).toBe(false));
  await act(async () => pending.fail(new Error('offline')));
  await expect(saved).resolves.toBe(false);
  await waitFor(() => expect(result.current.cached?.notify_care).toBe(true));
  expect(result.current.form.error).toMatch(/connection/);
});

it('keeps a later change when an earlier one fails', async () => {
  const { result, source } = await setup();
  const real = source.updateAgentSettings.bind(source);
  const first = gate<never>();
  source.updateAgentSettings = jest.fn().mockImplementationOnce(() => first.promise).mockImplementation(real);
  let second!: Promise<boolean>;
  await act(async () => {
    void result.current.form.setNotify('notify_morning', false);
  });
  await act(async () => {
    second = result.current.form.setLockScreen(false);
  });
  await waitFor(() => expect(result.current.cached?.show_on_lock_screen).toBe(false));
  await act(async () => first.fail(new DataError('nope', '23514')));
  await act(async () => {
    await second;
  });
  await waitFor(() => expect(result.current.cached?.notify_morning).toBe(true));
  expect(result.current.cached?.show_on_lock_screen).toBe(false);
  expect((await source.getAgentSettings('p')).show_on_lock_screen).toBe(false);
});

it('saves quiet hours that cross midnight and refuses equal times without calling the server', async () => {
  const { result, source } = await setup();
  const update = jest.spyOn(source, 'updateAgentSettings');
  await act(async () => {
    await result.current.form.setQuietTime('from', '23:30');
  });
  expect(update).toHaveBeenLastCalledWith(expect.any(String), { quiet_start: '23:30:00', quiet_end: '07:00:00' });
  update.mockClear();
  await act(async () => {
    await result.current.form.setQuietTime('until', '23:30');
  });
  expect(update).not.toHaveBeenCalled();
  expect(result.current.form.error).toMatch(/different times/);
  expect(result.current.cached?.quiet_end).toBe('07:00:00');
});

it('turns quiet hours off and back on', async () => {
  const { result } = await setup();
  await act(async () => {
    await result.current.form.setQuietHours(false);
  });
  await waitFor(() => expect(result.current.cached?.quiet_end).toBe('22:00:00'));
  await act(async () => {
    await result.current.form.setQuietHours(true);
  });
  await waitFor(() => expect(result.current.cached?.quiet_end).toBe('07:00:00'));
});
