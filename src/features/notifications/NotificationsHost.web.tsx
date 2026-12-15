import { useChatUnread, useSession } from '@/data';
import { useAgentPlant } from '@/features/shell/useAgentPlant';

import { bannerTarget, useBannerScope } from './banner';
import { BannerLayer } from './BannerLayer';
import { useMessageLink } from './useMessageLink';
import { useOpenConversation } from './useOpenConversation';
import { usePermissionWatch } from './usePermissionWatch';
import { usePushRegistration } from './usePushRegistration';
import { useUnreadBanner } from './useUnreadBanner';
import { useAppBadge } from './useUnreadSync';
import { useDocumentTitle, useServiceWorker } from './useWebNotifications';

export function NotificationsHost() {
  const { name, plant } = useAgentPlant();
  const userId = useSession().session?.userId;
  useBannerScope(userId && plant ? `${userId}:${plant.id}` : null);
  const firstUnreadId = useChatUnread().data?.first_unread_id;
  const openConversation = useOpenConversation();
  usePermissionWatch();
  usePushRegistration();
  useServiceWorker(openConversation);
  useMessageLink(openConversation);
  useUnreadBanner(name);
  useDocumentTitle(useAppBadge());
  return <BannerLayer onOpen={(banner) => openConversation(bannerTarget(banner, firstUnreadId))} />;
}
