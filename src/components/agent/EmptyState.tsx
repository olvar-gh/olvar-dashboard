import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import type { SemanticIconName } from '@/components/icons';
import { Enter } from '@/components/motion';
import { colors, typography } from '@/theme';

import { IconBadge } from './shared';

export type EmptyStateProps = {
  title: string;
  body?: string;
  hero?: ReactNode;
  icon?: SemanticIconName;
  children?: ReactNode;
  animate?: boolean;
  align?: 'center' | 'left';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function EmptyState({ title, body, hero, icon, children, animate = false, align = 'center', style, testID }: EmptyStateProps) {
  const center = align === 'center';
  return (
    <View testID={testID} style={[styles.root, center && styles.center, style]}>
      {hero ? (
        <Enter kind="hero" animate={animate}>
          {hero}
        </Enter>
      ) : icon ? (
        <Enter kind="hero" animate={animate}>
          <IconBadge icon={icon} size={56} glyph={26} color={colors.brand.olive} />
        </Enter>
      ) : null}
      <Enter kind="heroItem" delay={120} animate={animate} style={[styles.text, center && styles.center]}>
        <Text accessibilityRole="header" style={[styles.title, center && styles.textCenter]}>
          {title}
        </Text>
        {body ? <Text style={[styles.body, center && styles.textCenter]}>{body}</Text> : null}
      </Enter>
      {children ? (
        <Enter kind="heroItem" delay={400} animate={animate} style={[styles.actions, center && styles.center]}>
          {children}
        </Enter>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16, paddingVertical: 24 },
  center: { alignItems: 'center' },
  text: { gap: 6, maxWidth: 420 },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
  body: { ...typography.iosSubheadline, color: colors.text.secondary },
  textCenter: { textAlign: 'center' },
  actions: { gap: 8, width: '100%', maxWidth: 420 },
});
