import { onlineManager } from '@tanstack/react-query';
import { getNetworkStateAsync } from 'expo-network';

export async function isOffline(): Promise<boolean> {
  if (!onlineManager.isOnline()) return true;
  try {
    const state = await getNetworkStateAsync();
    return state.isConnected === false || state.isInternetReachable === false;
  } catch {
    return false;
  }
}
