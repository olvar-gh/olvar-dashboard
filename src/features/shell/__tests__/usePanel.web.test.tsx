import { Pressable, Text } from 'react-native';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { PanelHostProvider, usePanelHost } from '../PanelHost';
import { usePanel } from '../usePanel.web';

function Probe() {
  const panel = usePanel();
  const host = usePanelHost();
  return (
    <>
      <Text testID="current">{panel.current ?? 'none'}</Text>
      <Text testID="params">{JSON.stringify(panel.params)}</Text>
      <Text testID="anchor">{JSON.stringify(host?.anchor ?? null)}</Text>
      <Pressable testID="open-mood" onPress={() => panel.open('mood')} />
      <Pressable
        testID="open-insight"
        onPress={() => panel.open('insight', { params: { insight: '7' }, anchor: { x: 10, y: 20, width: 30, height: 40 } })}
      />
      <Pressable testID="close" onPress={panel.close} />
    </>
  );
}

function Screen() {
  return (
    <PanelHostProvider>
      <Probe />
    </PanelHostProvider>
  );
}

describe('usePanel on web', () => {
  it('keeps the open panel in the URL so it deep links, and clears it on close', async () => {
    const app = await renderRouter({ index: Screen }, { initialUrl: '/?scenario=thirsty' });
    expect(screen.getByTestId('current').props.children).toBe('none');

    await fireEvent.press(screen.getByTestId('open-mood'));
    expect(app.getSearchParams()).toMatchObject({ panel: 'mood', scenario: 'thirsty' });
    expect(screen.getByTestId('current').props.children).toBe('mood');

    await fireEvent.press(screen.getByTestId('close'));
    expect(app.getSearchParams().panel).toBeUndefined();
    expect(app.getSearchParams()).toMatchObject({ scenario: 'thirsty' });
    expect(screen.getByTestId('current').props.children).toBe('none');
  });

  it('swaps a second panel in place with its own params and remembers the popover anchor', async () => {
    const app = await renderRouter({ index: Screen }, { initialUrl: '/?panel=mood' });
    expect(screen.getByTestId('current').props.children).toBe('mood');
    await fireEvent.press(screen.getByTestId('open-insight'));
    expect(app.getSearchParams()).toMatchObject({ panel: 'insight', insight: '7' });
    expect(screen.getByTestId('params').props.children).toBe('{"insight":"7"}');
    expect(JSON.parse(screen.getByTestId('anchor').props.children)).toEqual({ x: 10, y: 20, width: 30, height: 40 });
    await act(async () => fireEvent.press(screen.getByTestId('close')));
    expect(app.getSearchParams().insight).toBeUndefined();
  });

  it('ignores an unknown panel in the URL', async () => {
    await renderRouter({ index: Screen }, { initialUrl: '/?panel=sensors' });
    expect(screen.getByTestId('current').props.children).toBe('none');
  });
});
