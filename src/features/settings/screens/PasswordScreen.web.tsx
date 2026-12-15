import { Redirect } from 'expo-router';

import { hrefs } from '@/components/shell';

export function PasswordScreen() {
  return <Redirect href={hrefs.account} />;
}
