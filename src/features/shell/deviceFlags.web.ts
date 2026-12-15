import { flagStore, type FlagStore, type KeyValueStorage } from './flagStore';

export type { FlagStore } from './flagStore';

function browserStorage(): KeyValueStorage | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  const storage = window.localStorage;
  return { getItemSync: (key) => storage.getItem(key), setItemSync: (key, value) => storage.setItem(key, value) };
}

export const deviceFlags: FlagStore = flagStore(browserStorage());
