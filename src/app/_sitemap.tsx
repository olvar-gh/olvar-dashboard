import { Sitemap } from 'expo-router';

import NotFoundScreen from '@/app/+not-found';

export default function SitemapScreen() {
  return __DEV__ ? <Sitemap /> : <NotFoundScreen />;
}
