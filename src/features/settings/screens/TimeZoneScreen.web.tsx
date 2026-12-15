import { Redirect } from 'expo-router';

import { hrefs } from '@/components/shell';

export function TimeZoneScreen() {
  return <Redirect href={hrefs.account} />;
}
