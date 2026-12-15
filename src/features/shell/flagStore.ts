export type FlagStore = {
  get: (key: string) => string | null;
  set: (key: string, value: string) => void;
};

export type KeyValueStorage = {
  getItemSync: (key: string) => string | null;
  setItemSync: (key: string, value: string) => void;
};

export function flagStore(storage: KeyValueStorage | null): FlagStore {
  const memory = new Map<string, string>();
  return {
    get: (key) => {
      try {
        return storage?.getItemSync(key) ?? memory.get(key) ?? null;
      } catch {
        return memory.get(key) ?? null;
      }
    },
    set: (key, value) => {
      memory.set(key, value);
      try {
        storage?.setItemSync(key, value);
      } catch {
        memory.set(key, value);
      }
    },
  };
}
