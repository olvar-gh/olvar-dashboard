import { createRetryKeys } from '../retryKeys';

describe('retry keys', () => {
  it('reuses the key for an action until it settles, then mints a fresh one', () => {
    let n = 0;
    const keys = createRetryKeys(() => `key-${++n}`);
    expect(keys.keyFor('log:130')).toBe('key-1');
    expect(keys.keyFor('log:130')).toBe('key-1');
    expect(keys.keyFor('log:131')).toBe('key-2');
    keys.settle('log:130');
    expect(keys.keyFor('log:130')).toBe('key-3');
    expect(keys.keyFor('log:131')).toBe('key-2');
  });

  it('mints valid idempotency keys by default', () => {
    const key = createRetryKeys().keyFor('log:1');
    expect(key.length).toBeGreaterThanOrEqual(8);
    expect(key.length).toBeLessThanOrEqual(64);
  });
});
