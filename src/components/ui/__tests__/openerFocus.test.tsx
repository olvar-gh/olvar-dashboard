import { render } from '@testing-library/react-native';
import { useLayoutEffect, useRef } from 'react';

import { nextOpenerState, openerToRestore, useReturnFocusToOpener } from '../openerFocus';

type FakeElement = { name: string; isConnected: boolean; focus: jest.Mock };

const body = { name: 'BODY' };
const fakeDocument: { activeElement: unknown; body: unknown } = { activeElement: body, body };

function element(name: string): FakeElement {
  const el: FakeElement = {
    name,
    isConnected: true,
    focus: jest.fn(() => {
      fakeDocument.activeElement = el;
    }),
  };
  return el;
}

const search = element('Search');

function Layer({ visible }: { visible: boolean }) {
  const returnFocus = useReturnFocusToOpener(visible);
  const shown = useRef(false);
  useLayoutEffect(() => {
    if (visible) {
      shown.current = true;
      search.focus();
      return;
    }
    if (!shown.current) return;
    shown.current = false;
    if (fakeDocument.activeElement === search) fakeDocument.activeElement = body;
    returnFocus();
  }, [visible, returnFocus]);
  return null;
}

const globals = globalThis as unknown as { document?: unknown };
let previous: unknown;

beforeEach(() => {
  previous = globals.document;
  globals.document = fakeDocument;
  fakeDocument.activeElement = body;
});

afterEach(() => {
  globals.document = previous;
});

describe('openerToRestore', () => {
  it('returns the opener only when focus was lost and the opener is still in the document', () => {
    const opener = { focus: jest.fn(), isConnected: true };
    expect(openerToRestore(opener, { activeElement: body, body })).toBe(opener);
    expect(openerToRestore(opener, { activeElement: null, body })).toBe(opener);
    expect(openerToRestore(opener, { activeElement: {}, body })).toBeNull();
    expect(openerToRestore({ focus: jest.fn(), isConnected: false }, { activeElement: body, body })).toBeNull();
    expect(openerToRestore(body, { activeElement: body, body })).toBeNull();
    expect(openerToRestore(null, { activeElement: body, body })).toBeNull();
  });
});

describe('nextOpenerState', () => {
  it('records the focused control when the layer opens and keeps it when it closes', () => {
    const opener = {};
    const closed = { visible: false, opener: null };
    const open = nextOpenerState(closed, true, opener);
    expect(open).toEqual({ visible: true, opener });
    expect(nextOpenerState(open, true, {})).toBe(open);
    expect(nextOpenerState(open, false, null)).toEqual({ visible: false, opener });
  });
});

describe('useReturnFocusToOpener', () => {
  it('returns focus to the control that opened the layer, even when the layer focused a field on open', async () => {
    const zone = element('Time zone');
    zone.focus();
    const view = await render(<Layer visible={false} />);
    await view.rerender(<Layer visible />);
    expect(fakeDocument.activeElement).toBe(search);
    await view.rerender(<Layer visible={false} />);
    expect(fakeDocument.activeElement).toBe(zone);
  });

  it('does not take focus back when something else already holds it', async () => {
    const zone = element('Time zone');
    const elsewhere = element('Close');
    zone.focus();
    const view = await render(<Layer visible={false} />);
    await view.rerender(<Layer visible />);
    elsewhere.focus();
    await view.rerender(<Layer visible={false} />);
    expect(fakeDocument.activeElement).toBe(elsewhere);
    expect(zone.focus).toHaveBeenCalledTimes(1);
  });

  it('does not focus an opener that left the document', async () => {
    const zone = element('Time zone');
    zone.focus();
    const view = await render(<Layer visible={false} />);
    await view.rerender(<Layer visible />);
    zone.isConnected = false;
    await view.rerender(<Layer visible={false} />);
    expect(fakeDocument.activeElement).toBe(body);
  });
});
