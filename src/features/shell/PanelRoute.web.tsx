import { Redirect, useLocalSearchParams } from 'expo-router';

import { panelHref } from './panelHref';
import type { PanelName } from './panels';

export function stringParams(query: Readonly<Record<string, unknown>>): Record<string, string> {
  return Object.fromEntries(Object.entries(query).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
}

export function PanelRoute({ panel }: { panel: PanelName }) {
  const query = useLocalSearchParams();
  return <Redirect href={panelHref(panel, { params: stringParams(query) })} />;
}
