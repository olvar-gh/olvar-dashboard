import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

import type { AnchorRect } from './panels';

export type PanelHostState = {
  anchor: AnchorRect | null;
  setAnchor: (anchor: AnchorRect | null) => void;
  markPushed: () => void;
  takePushed: () => boolean;
  rememberFocus: (element: unknown) => void;
  takeFocus: () => unknown;
};

const PanelHostContext = createContext<PanelHostState | null>(null);

export function usePanelHost(): PanelHostState | null {
  return useContext(PanelHostContext);
}

export function PanelHostProvider({ children }: { children: ReactNode }) {
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  const pushed = useRef(false);
  const focus = useRef<unknown>(null);
  const value = useMemo<PanelHostState>(
    () => ({
      anchor,
      setAnchor,
      markPushed: () => {
        pushed.current = true;
      },
      takePushed: () => {
        const was = pushed.current;
        pushed.current = false;
        return was;
      },
      rememberFocus: (element) => {
        focus.current = element;
      },
      takeFocus: () => {
        const element = focus.current;
        focus.current = null;
        return element;
      },
    }),
    [anchor],
  );
  return <PanelHostContext.Provider value={value}>{children}</PanelHostContext.Provider>;
}
