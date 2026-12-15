import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { useMemo } from 'react';

import { hrefs } from '@/components/shell';

import { panelHref } from './panelHref';
import { iosPresentation, panelFromPathname, panelParamsFrom, type PanelControl } from './panels';

export { panelHref } from './panelHref';

export function usePanel(): PanelControl {
  const router = useRouter();
  const pathname = usePathname();
  const query = useGlobalSearchParams();
  const current = panelFromPathname(pathname);
  const params = useMemo(() => panelParamsFrom(current, query), [current, query]);
  return useMemo(
    () => ({
      current,
      params,
      open: (panel, options) => {
        if (current === panel) return;
        if (current && iosPresentation[current].kind === 'sheet') router.replace(panelHref(panel, options));
        else router.push(panelHref(panel, options));
      },
      close: () => {
        if (router.canGoBack()) router.back();
        else router.replace(hrefs.home);
      },
    }),
    [current, params, router],
  );
}
