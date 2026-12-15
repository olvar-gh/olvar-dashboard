import { Redirect } from 'expo-router';

import { hrefs } from '@/components/shell';

export default function ChatRoute() {
  return <Redirect href={hrefs.home} />;
}
