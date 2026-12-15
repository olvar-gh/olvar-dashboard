import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';

import { createPermissionStore, iosPermissionState, webPermissionState } from '../permission';
import { permissionStore } from '../system';
import { useNotificationPermission } from '../useNotificationPermission';

const mock = (Notifications as unknown as { __mock: typeof import('../../../../__mocks__/expo-notifications').__mock }).__mock;
const { IosAuthorizationStatus } = jest.requireActual<typeof import('../../../../__mocks__/expo-notifications')>(
  '../../../../__mocks__/expo-notifications',
);

beforeEach(() => {
  mock.reset();
  permissionStore.set('undetermined');
});

describe('permission state machine', () => {
  it('maps the iOS authorization status, counting provisional and ephemeral as allowed', () => {
    expect(iosPermissionState({ status: 'undetermined', ios: { status: 0 } })).toBe('undetermined');
    expect(iosPermissionState({ status: 'denied', ios: { status: 1 } })).toBe('denied');
    expect(iosPermissionState({ status: 'granted', ios: { status: 2 } })).toBe('granted');
    expect(iosPermissionState({ status: 'undetermined', ios: { status: 3 } })).toBe('granted');
    expect(iosPermissionState({ status: 'undetermined', ios: { status: 4 } })).toBe('granted');
    expect(iosPermissionState({ status: 'granted', granted: true })).toBe('granted');
    expect(iosPermissionState({ status: 'denied' })).toBe('denied');
  });

  it('maps the browser permission and treats a missing API as unsupported', () => {
    expect(webPermissionState('default')).toBe('undetermined');
    expect(webPermissionState('granted')).toBe('granted');
    expect(webPermissionState('denied')).toBe('denied');
    expect(webPermissionState(undefined)).toBe('unsupported');
  });

  it('notifies listeners only on a change', () => {
    const store = createPermissionStore('undetermined');
    const listener = jest.fn();
    const stop = store.subscribe(listener);
    store.set('undetermined');
    store.set('granted');
    store.set('granted');
    stop();
    store.set('denied');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.get()).toBe('denied');
  });
});

describe('useNotificationPermission (iOS)', () => {
  it('reads the current state and asks with the native alert only on request', async () => {
    const hook = await renderHook(() => useNotificationPermission());
    await waitFor(() => expect(Notifications.getPermissionsAsync).toHaveBeenCalled());
    expect(hook.result.current.state).toBe('undetermined');
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();

    let next: string | undefined;
    await act(async () => {
      next = await hook.result.current.request();
    });
    expect(next).toBe('granted');
    expect(hook.result.current.state).toBe('granted');
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledWith({ ios: { allowAlert: true, allowBadge: true, allowSound: true } });
  });

  it('reports a refusal as denied and sends the person to Settings to change it', async () => {
    mock.setPermission(IosAuthorizationStatus.NOT_DETERMINED, IosAuthorizationStatus.DENIED);
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    const hook = await renderHook(() => useNotificationPermission());
    await act(async () => {
      await hook.result.current.request();
    });
    expect(hook.result.current.state).toBe('denied');
    hook.result.current.openSystemSettings();
    expect(openSettings).toHaveBeenCalled();
  });

  it('starts as allowed when iOS already allows notifications', async () => {
    mock.setPermission(IosAuthorizationStatus.AUTHORIZED);
    const hook = await renderHook(() => useNotificationPermission());
    await waitFor(() => expect(hook.result.current.state).toBe('granted'));
  });
});
