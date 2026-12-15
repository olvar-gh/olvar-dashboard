import { useChatUnread, useSession } from '@/data';
import { useAgentPlant } from '@/features/shell/useAgentPlant';

import { bannerTarget, useBannerScope } from './banner';
import { BannerLayer } from './BannerLayer';
import {
  useForegroundNotifications, useNotificationCategories, useNotificationResponses, usePushTokenRefresh,
  useTestNotificationMenu,
} from './useNativeNotifications';
import { useMessageLink } from './useMessageLink';
import { useOpenConversation } from './useOpenConversation';
import { usePermissionWatch } from './usePermissionWatch';
import { usePushRegistration } from './usePushRegistration';
import { useUnreadBanner } from './useUnreadBanner';
import { useAppBadge } from './useUnreadSync';

export function NotificationsHost() {
  const { name, plant } = useAgentPlant();
  const userId = useSession().session?.userId;
  useBannerScope(userId && plant ? `${userId}:${plant.id}` : null);
  const firstUnreadId = useChatUnread().data?.first_unread_id;
  const openConversation = useOpenConversation();
  usePermissionWatch();
  usePushRegistration();
  usePushTokenRefresh();
  useNotificationCategories();
  useForegroundNotifications(name);
  useNotificationResponses();
  useMessageLink(openConversation);
  useTestNotificationMenu(name);
  useUnreadBanner(name);
  useAppBadge();
  return <BannerLayer onOpen={(banner) => openConversation(bannerTarget(banner, firstUnreadId))} />;
}
