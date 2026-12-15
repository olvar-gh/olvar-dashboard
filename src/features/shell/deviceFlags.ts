import Storage from 'expo-sqlite/kv-store';

import { flagStore, type FlagStore } from './flagStore';

export type { FlagStore } from './flagStore';

export const deviceFlags: FlagStore = flagStore(Storage);
