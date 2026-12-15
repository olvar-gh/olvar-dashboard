import { focusFirst } from './focusTrap';

type TrackedElement = {
  isConnected?: boolean;
  disabled?: boolean;
  getAttribute?(name: string): string | null;
  scrollIntoView?(options: ScrollIntoViewOptions): void;
};

function disabled(el: TrackedElement): boolean {
  return el.disabled === true || el.getAttribute?.('aria-disabled') === 'true';
}

type FocusDocument = { activeElement: unknown; body: unknown };

export function focusLeftRemovedView(doc: FocusDocument, last: TrackedElement | null): boolean {
  const lost = doc.activeElement == null || doc.activeElement === doc.body;
  return lost && !!last && last.isConnected === false;
}

type FocusChange = { target: TrackedElement | null };

type PanelNode = {
  querySelectorAll(selector: string): ArrayLike<{ closest?(selector: string): unknown }>;
  addEventListener(type: string, listener: (event: FocusChange) => void): void;
  removeEventListener(type: string, listener: (event: FocusChange) => void): void;
};

export function liveViewHeading(panel: PanelNode, titleId: string): unknown {
  return Array.from(panel.querySelectorAll(`[id="${titleId}"]`)).find((el) => !el.closest?.('[inert], [aria-hidden="true"]')) ?? null;
}

type Observer = { observe: (target: never, options: MutationObserverInit) => void; disconnect: () => void };

type WatchEnvironment = {
  doc: FocusDocument;
  observe: (callback: () => void) => Observer;
  defer: (callback: () => void) => void;
};

function browserEnvironment(): WatchEnvironment {
  return {
    doc: document,
    observe: (callback) => new MutationObserver(callback) as unknown as Observer,
    defer: (callback) => {
      setTimeout(callback, 0);
    },
  };
}

export function keepFocusInPanelViews(panel: PanelNode, titleId: string, env: WatchEnvironment = browserEnvironment()): () => void {
  let last: TrackedElement | null = null;
  let pending: { control: TrackedElement; heading: unknown } | null = null;
  let active = true;
  const recover = () => {
    if (!active) return;
    const { activeElement, body } = env.doc;
    const lost = activeElement == null || activeElement === body;
    if (pending) {
      const { control, heading } = pending;
      const current = liveViewHeading(panel, titleId);
      if (activeElement === heading && heading === current && control.isConnected !== false) {
        if (disabled(control)) return;
        pending = null;
        focusFirst(control, current);
        control.scrollIntoView?.({ block: 'center', inline: 'nearest' });
        return;
      }
      pending = null;
      if (lost || activeElement === heading) focusFirst(current, panel);
      return;
    }
    if (focusLeftRemovedView(env.doc, last)) {
      last = null;
      focusFirst(liveViewHeading(panel, titleId), panel);
    } else if (last && (lost || activeElement === last) && disabled(last)) {
      const control = last;
      const heading = liveViewHeading(panel, titleId) ?? panel;
      focusFirst(heading, panel);
      pending = { control, heading };
    }
  };
  const onFocusIn = (event: FocusChange) => {
    pending = null;
    last = event.target;
  };
  const onFocusOut = (event: FocusChange) => {
    const left = event.target;
    env.defer(() => {
      if (left !== last) return;
      if (left && left.isConnected !== false && !disabled(left) && (env.doc.activeElement == null || env.doc.activeElement === env.doc.body)) {
        pending = null;
        last = null;
        return;
      }
      recover();
    });
  };
  const observer = env.observe(recover);
  observer.observe(panel as never, { childList: true, subtree: true, attributeFilter: ['disabled', 'aria-disabled'] });
  panel.addEventListener('focusin', onFocusIn);
  panel.addEventListener('focusout', onFocusOut);
  return () => {
    active = false;
    observer.disconnect();
    panel.removeEventListener('focusin', onFocusIn);
    panel.removeEventListener('focusout', onFocusOut);
  };
}
