import { focusLeftRemovedView, keepFocusInPanelViews, liveViewHeading } from '../focusRecovery';

type Node = {
  name: string;
  isConnected: boolean;
  disabled?: boolean;
  inert?: boolean;
  focus: jest.Mock;
  scrollIntoView: jest.Mock;
  closest: (selector: string) => unknown;
};

function node(name: string, doc: { activeElement: unknown }, inert = false): Node {
  const el: Node = {
    name,
    isConnected: true,
    inert,
    focus: jest.fn(() => {
      doc.activeElement = el;
    }),
    scrollIntoView: jest.fn(),
    closest: (selector: string) => (el.inert && selector.includes('[inert]') ? el : null),
  };
  return el;
}

function harness() {
  const body = { name: 'BODY' };
  const doc: { activeElement: unknown; body: unknown } = { activeElement: body, body };
  const title = node('title', doc);
  const listeners: Record<string, (event: never) => void> = {};
  let mutation: () => void = () => {};
  const deferred: (() => void)[] = [];
  const disconnect = jest.fn();
  const panel = {
    querySelectorAll: jest.fn(() => [title]),
    addEventListener: jest.fn((type: string, listener: (event: never) => void) => {
      listeners[type] = listener;
    }),
    removeEventListener: jest.fn((type: string) => {
      delete listeners[type];
    }),
    focus: jest.fn(),
  };
  const env = {
    doc,
    observe: (callback: () => void) => {
      mutation = callback;
      return { observe: jest.fn(), disconnect };
    },
    defer: (callback: () => void) => {
      deferred.push(callback);
    },
  };
  const stop = keepFocusInPanelViews(panel, 'panel-title', env);
  const focusIn = (el: Node) => {
    doc.activeElement = el;
    listeners.focusin?.({ target: el } as never);
  };
  const remove = (el: Node) => {
    el.isConnected = false;
    if (doc.activeElement === el) doc.activeElement = body;
  };
  const flush = () => deferred.splice(0).forEach((run) => run());
  return { doc, body, title, panel, listeners, stop, focusIn, remove, flush, mutate: () => mutation(), disconnect };
}

describe('focusLeftRemovedView', () => {
  const body = {};
  it('is true only when focus fell to the body from an element that left the document', () => {
    expect(focusLeftRemovedView({ activeElement: body, body }, { isConnected: false })).toBe(true);
    expect(focusLeftRemovedView({ activeElement: null, body }, { isConnected: false })).toBe(true);
    expect(focusLeftRemovedView({ activeElement: body, body }, { isConnected: true })).toBe(false);
    expect(focusLeftRemovedView({ activeElement: {}, body }, { isConnected: false })).toBe(false);
    expect(focusLeftRemovedView({ activeElement: body, body }, null)).toBe(false);
  });
});

describe('liveViewHeading', () => {
  it('skips the heading of a leaving, inert view', () => {
    const doc = { activeElement: null };
    const stale = node('stale', doc, true);
    const live = node('live', doc);
    expect(liveViewHeading({ querySelectorAll: () => [stale, live], addEventListener: jest.fn(), removeEventListener: jest.fn() }, 'panel-title')).toBe(live);
    expect(liveViewHeading({ querySelectorAll: () => [stale], addEventListener: jest.fn(), removeEventListener: jest.fn() }, 'panel-title')).toBeNull();
  });
});

describe('keepFocusInPanelViews', () => {
  function saving() {
    const h = harness();
    const save = node('Save', h.doc);
    h.focusIn(save);
    save.disabled = true;
    h.doc.activeElement = h.body;
    h.listeners.focusout({ target: save } as never);
    h.mutate();
    h.flush();
    expect(h.doc.activeElement).toBe(h.title);
    return { ...h, save };
  }

  it('returns focus and reveals the control when it becomes available in the same view', () => {
    const h = saving();
    h.mutate();
    expect(h.save.scrollIntoView).not.toHaveBeenCalled();
    h.save.disabled = false;
    h.mutate();
    expect(h.doc.activeElement).toBe(h.save);
    expect(h.save.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('uses the new heading when the view changes during a save', () => {
    const h = saving();
    const profile = node('Profile', h.doc);
    h.panel.querySelectorAll.mockReturnValue([profile]);
    h.remove(h.save);
    h.remove(h.title);
    h.mutate();
    expect(h.doc.activeElement).toBe(profile);
    expect(h.save.scrollIntoView).not.toHaveBeenCalled();
  });

  it('does not reclaim focus after the user moves on during a save', () => {
    const h = saving();
    const close = node('Close', h.doc);
    h.focusIn(close);
    h.save.disabled = false;
    h.mutate();
    expect(h.doc.activeElement).toBe(close);
    expect(h.save.scrollIntoView).not.toHaveBeenCalled();
  });

  it('moves focus to the panel heading when the focused control is swapped out with its view', () => {
    const h = harness();
    const edit = node('Edit plant profile', h.doc);
    h.focusIn(edit);
    h.remove(edit);
    h.mutate();
    expect(h.doc.activeElement).toBe(h.title);
    expect(h.panel.querySelectorAll).toHaveBeenCalledWith('[id="panel-title"]');
  });

  it('also recovers when the browser reports focusout for the removed control', () => {
    const h = harness();
    const save = node('Save', h.doc);
    h.focusIn(save);
    h.remove(save);
    h.listeners.focusout({ target: save } as never);
    h.flush();
    expect(h.doc.activeElement).toBe(h.title);
  });

  it('leaves focus alone when it moved to another control or a nested layer', () => {
    const h = harness();
    const edit = node('Edit plant profile', h.doc);
    const other = node('Close', h.doc);
    h.focusIn(edit);
    h.listeners.focusout({ target: edit } as never);
    h.focusIn(other);
    h.flush();
    h.remove(edit);
    h.mutate();
    expect(h.doc.activeElement).toBe(other);

    const zone = node('Time zone', h.doc);
    h.focusIn(zone);
    h.listeners.focusout({ target: zone } as never);
    h.doc.activeElement = { name: 'Search' };
    h.flush();
    h.mutate();
    expect(h.title.focus).not.toHaveBeenCalled();
  });

  it('forgets a control the user left by clicking outside any control', () => {
    const h = harness();
    const chip = node('chip', h.doc);
    h.focusIn(chip);
    h.doc.activeElement = h.body;
    h.listeners.focusout({ target: chip } as never);
    h.flush();
    h.remove(chip);
    h.mutate();
    expect(h.doc.activeElement).toBe(h.body);
  });

  it('does nothing after it is stopped', () => {
    const h = harness();
    const edit = node('Edit plant profile', h.doc);
    h.focusIn(edit);
    h.stop();
    h.remove(edit);
    h.mutate();
    expect(h.doc.activeElement).toBe(h.body);
    expect(h.disconnect).toHaveBeenCalled();
    expect(h.panel.removeEventListener).toHaveBeenCalledWith('focusin', expect.any(Function));
    expect(h.panel.removeEventListener).toHaveBeenCalledWith('focusout', expect.any(Function));
  });
});
