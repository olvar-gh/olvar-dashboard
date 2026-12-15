import { useState } from 'react';

type Focusable = { focus: (options?: { preventScroll?: boolean }) => void; isConnected?: boolean };

type FocusDocument = { activeElement: unknown; body: unknown };

function currentDocument(): FocusDocument | null {
  return typeof document === 'undefined' ? null : document;
}

export function focusIsLost(doc: FocusDocument): boolean {
  return doc.activeElement == null || doc.activeElement === doc.body;
}

export function openerToRestore(opener: unknown, doc: FocusDocument): Focusable | null {
  const candidate = opener as Focusable | null;
  if (!candidate || typeof candidate.focus !== 'function' || candidate === doc.body) return null;
  if (candidate.isConnected === false || !focusIsLost(doc)) return null;
  return candidate;
}

type OpenerState = { visible: boolean; opener: unknown };

export function nextOpenerState(state: OpenerState, visible: boolean, active: unknown): OpenerState {
  if (state.visible === visible) return state;
  return { visible, opener: visible ? active : state.opener };
}

export function useReturnFocusToOpener(visible: boolean): () => void {
  const [state, setState] = useState<OpenerState>(() => ({ visible, opener: visible ? (currentDocument()?.activeElement ?? null) : null }));
  const next = nextOpenerState(state, visible, currentDocument()?.activeElement ?? null);
  if (next !== state) setState(next);
  const { opener } = next;
  return () => {
    const doc = currentDocument();
    if (doc) openerToRestore(opener, doc)?.focus({ preventScroll: true });
  };
}
