import { useEffect } from 'react';

import { refreshPermission, watchPermission } from './system';

export function usePermissionWatch(): void {
  useEffect(() => {
    void refreshPermission();
    return watchPermission();
  }, []);
}
