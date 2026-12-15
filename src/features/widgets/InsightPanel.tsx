import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState, IconBadge, PlainButton } from '@/components/agent';
import { SkeletonBlock, SkeletonSwitch } from '@/components/motion';
import { useInsights, useMarkInsightRead, type Insight } from '@/data';
import { PanelLayout, type PanelProps } from '@/features/shell';
import { agentRadius, colors, typography } from '@/theme';

import { insightPeriod } from './model';

function InsightDetail({ insight }: { insight: Insight }) {
  const { mutate, isError } = useMarkInsightRead();
  const attempted = useRef(false);
  const { id, title, body, read_at } = insight;
  useEffect(() => {
    if (read_at || attempted.current) return;
    attempted.current = true;
    mutate(id);
  }, [id, read_at, mutate]);

  return (
    <View style={styles.card}>
      <IconBadge icon="sparkle" size={44} glyph={22} tint={colors.data.lightTint} color={colors.brand.olive} />
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={styles.period}>{insightPeriod(insight)}</Text>
      <Text style={styles.body}>{body}</Text>
      {isError && !read_at ? (
        <PlainButton label="Retry marking as read" size="compact" onPress={() => mutate(id)} />
      ) : null}
    </View>
  );
}

export function InsightPanel({ onClose, presentation, params }: PanelProps) {
  const insights = useInsights();
  const [opened] = useState(params.insight);
  const selected = params.insight ?? opened;
  const insight = selected ? insights.data?.find((item) => String(item.id) === selected) : insights.data?.[0];
  return (
    <PanelLayout title="Insight" onClose={onClose} presentation={presentation} testID="insight-panel">
      <SkeletonSwitch loading={insights.isPending} skeleton={<SkeletonBlock height={200} radius={agentRadius.card} />}>
        {insight ? (
          <InsightDetail key={insight.id} insight={insight} />
        ) : insights.isError ? (
          <EmptyState title="Couldn’t load insights">
            <PlainButton label="Try again" onPress={() => void insights.refetch()} />
          </EmptyState>
        ) : selected ? (
          <EmptyState icon="sparkle" title="This insight is unavailable" />
        ) : (
          <EmptyState icon="sparkle" title="No insights yet" body="I’ll share patterns here as I learn from my readings." />
        )}
      </SkeletonSwitch>
    </PanelLayout>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface.card, borderRadius: agentRadius.card, padding: 20, gap: 12,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
  period: { ...typography.iosFootnote, color: colors.text.secondary },
  body: { ...typography.iosBody, color: colors.text.primary },
});
