import { useRouter } from 'expo-router';
import type { StyleProp, ViewStyle } from 'react-native';

import { ChatHeader } from '@/components/agent';
import { hrefs } from '@/components/shell';
import { useUnreadHeaderStatus } from '@/features/notifications/useUnreadSync';

import { useAgentPlant } from './useAgentPlant';
import { usePanel } from './usePanel';

export function AgentHeader({ style }: { style?: StyleProp<ViewStyle> }) {
  const { name, status, moodKey } = useAgentPlant();
  const panel = usePanel();
  const router = useRouter();
  const headerStatus = useUnreadHeaderStatus(status);
  return (
    <ChatHeader
      name={name}
      status={headerStatus}
      mood={moodKey}
      onPressName={() => panel.open('profile')}
      onPressSettings={() => router.push(hrefs.settings)}
      style={style}
      testID="chat-header"
    />
  );
}
