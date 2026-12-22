import NotFoundScreen from '@/app/+not-found';
import { RootNavigator } from '@/components/shell';

export default function DevLayout() {
  return __DEV__ ? <RootNavigator /> : <NotFoundScreen />;
}
