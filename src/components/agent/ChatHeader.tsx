import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icons';
import { Crossfade, MotionPressable } from '@/components/motion';
import { colors, motion, typography, type Mood } from '@/theme';

import { IconButton } from './IconButton';
import { PlantAvatar } from './PlantAvatar';

export type ChatHeaderProps = {
  name: string;
  status: string;
  mood: Mood;
  onPressName?: () => void;
  onPressSettings?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function ChatHeader({ name, status, mood, onPressName, onPressSettings, style, testID }: ChatHeaderProps) {
  return (
    <View testID={testID} style={[styles.row, style]}>
      <MotionPressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${status}`}
        accessibilityHint="Opens the plant profile"
        onPress={onPressName}
        disabled={!onPressName}
        pressScale={false}
        style={({ hovered }) => [styles.identity, hovered && styles.identityHover]}
      >
        <PlantAvatar size={48} mood={mood} pulseOnChange />
        <View style={styles.text}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={styles.name}>
              {name}
            </Text>
            <Icon name="chevron-down" size={13} color={colors.text.secondary} />
          </View>
          <Crossfade contentKey={status} enterDelay={motion.delay.innerContent}>
            <Text numberOfLines={2} style={styles.status}>
              {status}
            </Text>
          </Crossfade>
        </View>
      </MotionPressable>
      {onPressSettings ? (
        <IconButton icon="settings" accessibilityLabel="Settings" onPress={onPressSettings} testID={testID && `${testID}-settings`} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  identity: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 28 },
  identityHover: { opacity: 0.85 },
  text: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { ...typography.iosTitle3Emphasized, color: colors.text.primary, flexShrink: 1 },
  status: { ...typography.iosFootnote, color: colors.text.secondary },
});
