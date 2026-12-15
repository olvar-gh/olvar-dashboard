import { createContext, useContext, useEffect, useState } from 'react';

import type { DataSource } from './source';

export const DataSourceContext = createContext<DataSource | null>(null);

export function useDataSource(): DataSource {
  const source = useContext(DataSourceContext);
  if (!source) throw new Error('useDataSource must be used inside <DataProvider>');
  return source;
}

export function useNow(intervalMs: number, until?: Date | null): Date {
  const fixedNow = useContext(DataSourceContext)?.fixedNow;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (fixedNow) return;
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, fixedNow]);
  const untilMs = until?.getTime();
  useEffect(() => {
    if (fixedNow || untilMs == null) return;
    const delay = untilMs - Date.now();
    if (delay < 0) return;
    const id = setTimeout(() => setNow(new Date()), delay + 1);
    return () => clearTimeout(id);
  }, [untilMs, fixedNow]);
  return fixedNow ?? now;
}
