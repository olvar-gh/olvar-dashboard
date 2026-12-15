import { StyleSheet } from 'react-native';

import { Enter } from '@/components/motion';
import { PageScroll } from '@/components/shell';
import { Card, EmptyState } from '@/components/ui';
import { useSignOut } from '@/data';

export function NoPlantScreen() {
  const signOut = useSignOut();
  return (
    <PageScroll testID="no-plant" contentContainerStyle={styles.content}>
      <Card>
        <Enter kind="message" style={styles.body}>
          <EmptyState
            title="No plant set up yet"
            body="Run the gateway setup to add your plant and its sensors, then reload this page."
            action={{ label: 'Sign out', onPress: () => signOut.mutate() }}
          />
        </Enter>
      </Card>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 96 },
  body: { minHeight: 240 },
});
