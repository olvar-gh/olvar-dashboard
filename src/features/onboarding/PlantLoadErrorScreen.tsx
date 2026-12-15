import { StyleSheet } from 'react-native';

import { Enter } from '@/components/motion';
import { PageScroll } from '@/components/shell';
import { Card, EmptyState } from '@/components/ui';

export function PlantLoadErrorScreen({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <PageScroll testID="plant-load-error" contentContainerStyle={styles.content}>
      <Card>
        <Enter kind="message" style={styles.body}>
          <EmptyState
            title="Could not load your plant"
            body="Check your connection and try again."
            action={{ label: retrying ? 'Trying again' : 'Try again', onPress: onRetry }}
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
