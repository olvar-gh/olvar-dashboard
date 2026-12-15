import { useNavigation, useRouter } from 'expo-router';
import { useCallback } from 'react';

export function useBackIfFocused() {
  const router = useRouter();
  const navigation = useNavigation();
  return useCallback(() => {
    if (navigation.isFocused()) router.back();
  }, [navigation, router]);
}
