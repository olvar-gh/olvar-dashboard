import { Navigator } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

export type WebStackOptions = {
  presentation?: 'page' | 'overlay';
};

export function WebStack({ overlays = [] }: { overlays?: string[] }) {
  return (
    <Navigator>
      {overlays.map((name) => (
        <Navigator.Screen key={name} name={name} options={{ presentation: 'overlay' } satisfies WebStackOptions} />
      ))}
      <WebStackContent />
    </Navigator>
  );
}

function WebStackContent() {
  const { state, descriptors } = Navigator.useContext();
  const presentation = (key: string) => (descriptors[key]?.options as WebStackOptions | undefined)?.presentation;

  let base = state.index;
  while (base > 0 && presentation(state.routes[base].key) === 'overlay') base--;
  const visible = state.routes.slice(base, state.index + 1);

  return (
    <>
      {visible.map((route, i) => (
        <Fragment key={route.key}>
          {i === 0 && presentation(route.key) !== 'overlay' ? (
            descriptors[route.key].render()
          ) : (
            <View style={styles.overlay}>{descriptors[route.key].render()}</View>
          )}
        </Fragment>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'fixed' as ViewStyle['position'], top: 0, right: 0, bottom: 0, left: 0, zIndex: 10 },
});
