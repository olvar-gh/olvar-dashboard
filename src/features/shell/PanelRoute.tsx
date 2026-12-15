import { Stack } from 'expo-router';

import { panelComponents } from './panelRegistry';
import { iosPresentation, type PanelName } from './panels';
import { useAgentPlant } from './useAgentPlant';
import { usePanel } from './usePanel';

export function PanelRoute({ panel }: { panel: PanelName }) {
  const control = usePanel();
  const { name } = useAgentPlant();
  const Component = panelComponents[panel];
  const presentation = iosPresentation[panel].kind;
  return (
    <>
      {presentation === 'page' ? <Stack.Screen options={{ title: name }} /> : null}
      <Component onClose={control.close} params={control.params} presentation={presentation} />
    </>
  );
}
