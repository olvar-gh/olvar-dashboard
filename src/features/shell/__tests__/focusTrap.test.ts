import { createKeyLayerStack, focusableWithin, focusFirst, keyBelongsToPanel, nextFocusIndex, panelKeyAction, restoreFocus, trapTab, type PanelKeyEvent } from '../focusTrap';

function element(name: string, log: string[]) {
  return { name, focus: jest.fn(() => log.push(name)), getAttribute: () => null, isConnected: true };
}

describe('focus trap', () => {
  it('cycles forwards and backwards', () => {
    expect(nextFocusIndex(3, 2, false)).toBe(0);
    expect(nextFocusIndex(3, 0, true)).toBe(2);
    expect(nextFocusIndex(3, -1, false)).toBe(0);
    expect(nextFocusIndex(3, -1, true)).toBe(2);
    expect(nextFocusIndex(0, -1, false)).toBe(-1);
  });

  it('keeps Tab inside the container', () => {
    const log: string[] = [];
    const items = [element('title', log), element('close', log)];
    const container = { querySelectorAll: () => items, contains: () => true, focus: jest.fn() };
    const event = { shiftKey: false, preventDefault: jest.fn() };
    trapTab(event, container);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(log).toEqual(['title']);
  });

  it('skips controls inside a hidden or inert subtree, such as a panel that is fading out', () => {
    const log: string[] = [];
    const insideHidden = (name: string) => ({ ...element(name, log), closest: () => ({}) });
    const visible = (name: string) => ({ ...element(name, log), closest: () => null });
    const title = visible('pairing-title');
    const items = [title, visible('pairing-link'), insideHidden('mood-pair-sensor')];
    const container = { querySelectorAll: () => items, contains: () => true, focus: jest.fn() } as unknown as Parameters<typeof focusableWithin>[0];
    expect(focusableWithin(container).map((item) => (item as unknown as { name: string }).name)).toEqual(['pairing-title', 'pairing-link']);
    const scope = globalThis as { document?: unknown };
    scope.document = { activeElement: title };
    try {
      trapTab({ shiftKey: true, preventDefault: jest.fn() }, container);
    } finally {
      delete scope.document;
    }
    expect(log).toEqual(['pairing-link']);
  });

  it('focuses the title first, then the container, and restores the source', () => {
    const log: string[] = [];
    const title = element('title', log);
    const container = element('container', log);
    focusFirst(title, container);
    focusFirst(null, container);
    restoreFocus(element('source', log));
    restoreFocus({ ...element('gone', log), isConnected: false });
    restoreFocus(null);
    expect(log).toEqual(['title', 'container', 'source']);
  });
});

describe('keys for a drawer under a nested modal', () => {
  const inside = { id: 'inside' };
  const modalField = { id: 'modal-search' };
  const body = { id: 'body' };
  const drawer = { contains: (node: unknown) => node === inside, querySelectorAll: () => [], focus: () => undefined };

  it('leaves Escape and Tab to a modal layered above the drawer', () => {
    expect(keyBelongsToPanel(modalField, drawer, body)).toBe(false);
  });

  it('handles keys from inside the drawer or from the page body', () => {
    expect(keyBelongsToPanel(inside, drawer, body)).toBe(true);
    expect(keyBelongsToPanel(body, drawer, body)).toBe(true);
    expect(keyBelongsToPanel(null, drawer, body)).toBe(true);
    expect(keyBelongsToPanel(modalField, null, body)).toBe(true);
  });
});

describe('panel keys in the capture phase', () => {
  const field = { id: 'note' };
  const outside = { id: 'modal-field' };
  const body = { id: 'body' };
  const panel = { contains: (node: unknown) => node === field, querySelectorAll: () => [], focus: () => undefined };
  const key = (name: string, extra: Partial<PanelKeyEvent> = {}): PanelKeyEvent => ({ key: name, target: field, shiftKey: false, ...extra });

  it('closes on Escape and traps Tab from a text field inside the topmost panel', () => {
    expect(panelKeyAction(key('Escape'), true, panel, body)).toBe('close');
    expect(panelKeyAction(key('Tab'), true, panel, body)).toBe('tab');
    expect(panelKeyAction(key('Tab', { shiftKey: true }), true, panel, body)).toBe('tab');
    expect(panelKeyAction(key('a'), true, panel, body)).toBeNull();
  });

  it('ignores Escape while an input method composition is active', () => {
    expect(panelKeyAction(key('Escape', { isComposing: true }), true, panel, body)).toBeNull();
    expect(panelKeyAction(key('Escape', { keyCode: 229 }), true, panel, body)).toBeNull();
  });

  it('leaves keys to a layer above it and to a nested modal outside the panel', () => {
    expect(panelKeyAction(key('Escape'), false, panel, body)).toBeNull();
    expect(panelKeyAction(key('Escape', { target: outside }), true, panel, body)).toBeNull();
    expect(panelKeyAction(key('Tab', { target: outside }), true, panel, body)).toBeNull();
  });

  it('only the most recently opened layer is topmost, and closing it hands keys back', () => {
    const stack = createKeyLayerStack();
    const lower = stack.push();
    const upper = stack.push();
    expect(lower.isTopmost()).toBe(false);
    expect(upper.isTopmost()).toBe(true);
    upper.release();
    upper.release();
    expect(lower.isTopmost()).toBe(true);
    expect(stack.depth()).toBe(1);
    lower.release();
    expect(stack.depth()).toBe(0);
  });
});
