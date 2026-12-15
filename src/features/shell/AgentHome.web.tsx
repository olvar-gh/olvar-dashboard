import { StyleSheet, View, type ViewStyle } from 'react-native';

import { OlvarMark } from '@/components/shell';
import { ConversationScreen } from '@/features/conversation';
import { NoSensorState, OnboardingScreen } from '@/features/onboarding';
import { WidgetPills, WidgetRail } from '@/features/widgets';
import { agentLayout, colors, useBreakpoint } from '@/theme';

import { AgentHeader } from './AgentHeader';
import { AgentHomeGate, type HomeProps } from './AgentHomeGate';
import { PanelHostProvider } from './PanelHost';
import { PanelOverlay } from './PanelOverlay';
import { useAgentPlant } from './useAgentPlant';
import { agentWebLayout } from './webLayout';

const sticky = 'sticky' as ViewStyle['position'];
const lg = agentLayout.lg;

export function AgentHome() {
  return <AgentHomeGate content={HomeContent} />;
}

function HomeContent({ onboarding, finish }: HomeProps) {
  const { name, paired } = useAgentPlant();
  const layout = agentWebLayout(useBreakpoint().width);
  if (onboarding) {
    return (
      <View style={[styles.page, { paddingHorizontal: layout.pagePaddingX }]}>
        <View style={styles.brand}>
          <OlvarMark width={22.182} height={28} accessibilityLabel="Olvar" />
        </View>
        <OnboardingScreen name={name} onStart={finish} onSkip={finish} />
      </View>
    );
  }
  const phone = layout.mode === 'phone';
  const setup = paired === false ? <NoSensorState /> : undefined;
  return (
    <PanelHostProvider>
      <View testID="agent-home" style={styles.page}>
        <View testID="agent-home-header" style={[styles.header, { paddingHorizontal: layout.pagePaddingX }, phone && styles.headerPhone]}>
          <AgentHeader />
        </View>
        <View style={styles.body}>
          <View style={styles.region}>
            <View style={[styles.column, { maxWidth: phone ? undefined : layout.columnWidth }]}>
              {layout.mode === 'rail' ? null : (
                <WidgetPills
                  style={[styles.pills, { paddingHorizontal: phone ? layout.pagePaddingX : lg.conversation.paddingX - 8 }, phone && styles.pillsPhone]}
                />
              )}
              <ConversationScreen layout={phone ? 'phone' : 'desktop'} topInset={0} setup={setup} />
            </View>
          </View>
          {layout.mode === 'rail' ? (
            <View
              style={[
                styles.rail,
                { width: layout.railWidth, marginLeft: layout.railGap, marginRight: layout.pagePaddingX, top: layout.railTop },
              ]}
            >
              <WidgetRail width={layout.railWidth} />
            </View>
          ) : null}
        </View>
      </View>
      <PanelOverlay />
    </PanelHostProvider>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, backgroundColor: colors.bg.canvas },
  brand: { paddingTop: 24, paddingBottom: 24 },
  header: {
    position: sticky,
    top: 0,
    zIndex: 3,
    paddingTop: lg.header.y,
    paddingBottom: lg.dividerY - lg.header.y - lg.header.height,
    backgroundColor: colors.bg.canvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  headerPhone: { borderBottomWidth: 0, paddingBottom: 0 },
  body: { flexGrow: 1, flexDirection: 'row', alignItems: 'stretch' },
  region: { flex: 1, minWidth: 0, alignItems: 'center' },
  column: { flexGrow: 1, width: '100%' },
  pills: { flexGrow: 0, paddingTop: 15 },
  pillsPhone: {
    position: sticky,
    top: lg.header.y + lg.header.height,
    zIndex: 2,
    paddingTop: agentLayout.iphone.widgetRow.y - agentLayout.iphone.header.y - agentLayout.iphone.header.height,
    paddingBottom: 8,
    backgroundColor: colors.bg.canvas,
  },
  rail: { position: sticky, alignSelf: 'flex-start', marginTop: lg.rail.y - lg.dividerY },
});
