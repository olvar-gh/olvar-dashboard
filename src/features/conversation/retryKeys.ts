import { uuid } from 'expo';
import { useState } from 'react';

export type RetryKeys = {
  keyFor: (action: string) => string;
  settle: (action: string) => void;
};

export function createRetryKeys(newKey: () => string = () => uuid.v4()): RetryKeys {
  const keys = new Map<string, string>();
  return {
    keyFor: (action) => {
      const existing = keys.get(action);
      if (existing) return existing;
      const key = newKey();
      keys.set(action, key);
      return key;
    },
    settle: (action) => {
      keys.delete(action);
    },
  };
}

export function useRetryKeys(): RetryKeys {
  const [keys] = useState(createRetryKeys);
  return keys;
}
