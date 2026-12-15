type Focusable = { focus: (options?: { preventScroll?: boolean }) => void };

type ElementLike = Focusable & {
  querySelectorAll: (selector: string) => ArrayLike<ElementLike>;
  contains: (other: unknown) => boolean;
  getAttribute?: (name: string) => string | null;
  closest?: (selector: string) => unknown;
  isConnected?: boolean;
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
const HIDDEN_SUBTREE = '[aria-hidden="true"], [inert]';

function isFocusable(value: unknown): value is Focusable {
  return !!value && typeof (value as Focusable).focus === 'function';
}

export function focusableWithin(container: ElementLike): ElementLike[] {
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter(
    (el) => el.getAttribute?.('aria-hidden') !== 'true' && !el.closest?.(HIDDEN_SUBTREE),
  );
}

export function focusFirst(preferred: unknown, container: unknown): void {
  if (isFocusable(preferred)) {
    preferred.focus({ preventScroll: true });
    return;
  }
  if (isFocusable(container)) container.focus({ preventScroll: true });
}

export function nextFocusIndex(count: number, current: number, backwards: boolean): number {
  if (count === 0) return -1;
  if (current === -1) return backwards ? count - 1 : 0;
  return (current + (backwards ? -1 : 1) + count) % count;
}

export function trapTab(event: { shiftKey: boolean; preventDefault: () => void }, container: unknown): void {
  const root = container as ElementLike;
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const items = focusableWithin(root);
  const active: unknown = typeof document === 'undefined' ? null : document.activeElement;
  const index = items.findIndex((item) => item === active);
  const next = nextFocusIndex(items.length, index, event.shiftKey);
  event.preventDefault();
  if (next >= 0) items[next].focus();
}

export function restoreFocus(target: unknown): void {
  if (!isFocusable(target)) return;
  if ((target as ElementLike).isConnected === false) return;
  target.focus({ preventScroll: true });
}

export function keyBelongsToPanel(target: unknown, panel: unknown, body: unknown): boolean {
  if (!panel || typeof (panel as ElementLike).contains !== 'function') return true;
  if (target == null || target === body) return true;
  return (panel as ElementLike).contains(target);
}

const IME_PROCESS_KEY_CODE = 229;

export type PanelKeyEvent = {
  key: string;
  target: unknown;
  shiftKey: boolean;
  isComposing?: boolean;
  keyCode?: number;
};

export type PanelKeyAction = 'close' | 'tab' | null;

function composing(event: PanelKeyEvent): boolean {
  return event.isComposing === true || event.keyCode === IME_PROCESS_KEY_CODE;
}

export function panelKeyAction(event: PanelKeyEvent, topmost: boolean, panel: unknown, body: unknown): PanelKeyAction {
  if (!topmost || !keyBelongsToPanel(event.target, panel, body)) return null;
  if (event.key === 'Escape') return composing(event) ? null : 'close';
  if (event.key === 'Tab') return 'tab';
  return null;
}

export type KeyLayerStack = {
  push: () => { isTopmost: () => boolean; release: () => void };
  depth: () => number;
};

export function createKeyLayerStack(): KeyLayerStack {
  const layers: symbol[] = [];
  return {
    push() {
      const layer = Symbol('panel-key-layer');
      layers.push(layer);
      return {
        isTopmost: () => layers[layers.length - 1] === layer,
        release: () => {
          const index = layers.indexOf(layer);
          if (index >= 0) layers.splice(index, 1);
        },
      };
    },
    depth: () => layers.length,
  };
}

export const panelKeyLayers = createKeyLayerStack();
