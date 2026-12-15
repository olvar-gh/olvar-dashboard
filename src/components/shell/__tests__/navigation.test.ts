import { safeNext, signInReturnPath } from '../navigation';

describe('shell navigation', () => {
  describe.each([
    ['native (no origin)', undefined],
    ['web', 'https://app.olvar.test'],
  ])('sign-in return path on %s', (_name, origin) => {
    it.each([
      ['/profile', '/profile'],
      ['/settings/account', '/settings/account'],
      ['/?panel=mood', '/?panel=mood'],
      ['/settings#account', '/settings#account'],
      ['/sign-inx', '/sign-inx'],
    ])('keeps the in-app path %p', (next, expected) => {
      expect(safeNext(next, origin)).toBe(expected);
    });

    it.each([
      [undefined],
      [''],
      [['/chat']],
      ['sensors'],
      ['https://evil.example'],
      ['//evil.example'],
      ['/\\evil.example'],
      ['/\\/evil.example'],
      ['/\\\\evil.example'],
      ['/sensors\\..\\..\\evil.example'],
      ['/\t/evil.example'],
      ['/\n/evil.example'],
      ['/\r/evil.example'],
      ['/\u0000/evil.example'],
      ['/..//evil.example'],
      ['/.//evil.example'],
      ['/%2e%2e//evil.example'],
      ['/%2E//evil.example'],
      ['/sensors/../../evil.example'],
      ['/sign-in'],
      ['/sign-in?next=/sensors'],
      ['/sign-in/again'],
    ])('sends %p home', (next) => {
      expect(safeNext(next, origin)).toBe('/');
    });
  });

  it('rejects a path that resolves to another origin', () => {
    const RealURL = URL;
    const spy = jest
      .spyOn(globalThis, 'URL')
      .mockImplementation(
        (url: string | URL, base?: string | URL) =>
          ({ ...new RealURL(String(url), base), origin: 'https://evil.example' } as unknown as URL)
      );
    expect(safeNext('/profile', 'https://app.olvar.test')).toBe('/');
    spy.mockRestore();
  });
});

describe('signInReturnPath', () => {
  it('keeps the message of a signed-out link, so a push opened at /?message= survives sign in', () => {
    expect(signInReturnPath('/', { message: '130' })).toBe('/?message=130');
    expect(safeNext(signInReturnPath('/', { message: '130' }), 'https://app.olvar.test')).toBe('/?message=130');
    expect(signInReturnPath('/settings/devices', {})).toBe('/settings/devices');
    expect(signInReturnPath('/', { message: '7', panel: 'mood' })).toBe('/?panel=mood&message=7');
  });

  it('gives no return path for a bare home visit and never carries next or dev controls', () => {
    expect(signInReturnPath('/', {})).toBeNull();
    expect(signInReturnPath('/', { next: '/profile', session: 'signed-out', scenario: 'thirsty', fixture: 'offline' })).toBeNull();
    expect(signInReturnPath('/settings/check-ins', { session: 'signed-out' })).toBe('/settings/check-ins');
  });

  it('encodes values and repeats array params', () => {
    expect(signInReturnPath('/', { message: ['1', '2'], panel: 'a b&c' })).toBe('/?panel=a%20b%26c&message=1&message=2');
  });
});
