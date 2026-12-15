import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConversationScreen } from '@/features/conversation';
import { NoSensorState, OnboardingScreen } from '@/features/onboarding';
import { WidgetPills } from '@/features/widgets';
import { agentLayout, colors } from '@/theme';

import { AgentHeader } from './AgentHeader';
import { AgentHomeGate, type HomeProps } from './AgentHomeGate';
import { useAgentPlant } from './useAgentPlant';

const phone = agentLayout.iphone;

export function AgentHome() {
  return <AgentHomeGate content={HomeContent} />;
}

function HomeContent({ onboarding, finish }: HomeProps) {
  const insets = useSafeAreaInsets();
  const { name, paired } = useAgentPlant();
  const [chromeHeight, setChromeHeight] = useState(0);
  if (onboarding) {
    return (
      <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <OnboardingScreen name={name} onStart={finish} onSkip={finish} />
      </View>
    );
  }
  return (
    <View testID="agent-home" style={styles.root}>
      <ConversationScreen layout="phone" topInset={chromeHeight} setup={paired === false ? <NoSensorState /> : undefined} />
      <View
        pointerEvents="box-none"
        style={[styles.chrome, { paddingTop: insets.top }]}
        onLayout={(event) => setChromeHeight(event.nativeEvent.layout.height)}
      >
        <AgentHeader />
        <WidgetPills style={styles.pills} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  chrome: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: phone.pageMargin },
  pills: { marginTop: phone.widgetRow.y - phone.header.y - phone.header.height, flexGrow: 0 },
});
