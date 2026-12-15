/** @jest-environment node */
import fs from 'node:fs';
import path from 'node:path';

import { build, iconFill, readMark } from '../make-icons';

const root = path.resolve(__dirname, '../..');
const pngSize = (png: Buffer) => [png.readUInt32BE(16), png.readUInt32BE(20)];

describe('app icon', () => {
  it('points iOS at the Icon Composer file', () => {
    const { expo } = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
    expect(expo.ios.icon).toBe('./assets/olvar.icon');
    expect(fs.existsSync(path.join(root, 'assets/olvar.icon/icon.json'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'assets/expo.icon'))).toBe(false);
  });

  it('reads the sage fill and the mark from the Icon Composer file', () => {
    expect(iconFill({ fill: { solid: 'srgb:0.49020,0.54118,0.39216,1.00000' } })).toBe('#7d8a64');
    expect(() => iconFill({ fill: { 'automatic-gradient': 'x' } })).toThrow(/solid srgb fill/);
    expect(readMark('<svg viewBox="0 0 240 240"><path d="M1 1Z" fill="white"/></svg>')).toEqual({ viewBox: '0 0 240 240', paths: ['M1 1Z'] });
  });

  it('renders the PNGs at the sizes app.json expects', () => {
    const out = build();
    expect(pngSize(out['icon.png'])).toEqual([1024, 1024]);
    expect(pngSize(out['favicon.png'])).toEqual([48, 48]);
    expect(pngSize(out['notification-icon.png'])).toEqual([96, 96]);
    expect(pngSize(out['splash-icon.png'])[0]).toBe(228);
    for (const name of Object.keys(out)) {
      expect(pngSize(fs.readFileSync(path.join(root, 'assets/images', name)))).toEqual(pngSize(out[name as keyof typeof out]));
    }
  });
});
