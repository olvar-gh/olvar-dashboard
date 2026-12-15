import { Notice } from '@/components/ui';

import { pushConfigured } from './system';

export const PUSH_NOT_CONFIGURED =
  'Push is not set up for this site yet, so messages cannot reach this browser while Olvar is closed. In-app banners still show new messages while Olvar is open.';

export function PushSetupNotice({ testID = 'notifications-push-setup' }: { testID?: string }) {
  if (pushConfigured()) return null;
  return <Notice testID={testID}>{PUSH_NOT_CONFIGURED}</Notice>;
}
