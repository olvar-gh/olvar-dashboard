import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, typography } from '@/theme';

export type MessageMetaProps = {
  time: string;
  basis?: string;
  align?: 'left' | 'right';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function MessageMeta({ time, basis, align = 'left', style, testID }: MessageMetaProps) {
  const right = align === 'right';
  return (
    <View testID={testID} style={[styles.row, right && styles.right, style]}>
      <Text style={styles.text}>{basis ? `${time},` : time}</Text>
      {basis ? <Text style={styles.text}>{basis}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  right: { justifyContent: 'flex-end' },
  text: { ...typography.iosCaption1, color: colors.text.tertiary },
});
