import fs from 'node:fs';
import path from 'node:path';

import { SymbolView } from 'expo-symbols';
import type { ReactElement } from 'react';
import type { SvgProps } from 'react-native-svg';

import { colors } from '@/theme/tokens';

import { Icon, glyphs, iconGlyph, icons, iconSize, legacyIcons, semanticIcons, type GlyphKey, type IconName, type SemanticIconName } from '..';
import { CUSTOM_SPROUT, semanticSymbols, sfSymbols } from '../sf-symbols';

const { Icon: WebIcon } = jest.requireActual<typeof import('../Icon')>('../Icon.tsx');

type Props = SvgProps & { children?: unknown; name?: unknown; size?: number; weight?: string; tintColor?: string };
const element = (node: unknown) => node as ReactElement<Props>;
const draw = (key: GlyphKey) => element((glyphs[key].svg as (p: SvgProps) => ReactElement)({}));

const figmaSymbols = [
  'sparkle', 'drop', 'chevron.down', 'chevron.right', 'chevron.left', 'gearshape', 'plus', 'arrow.up', 'checkmark',
  'clock', 'clock.arrow.circlepath', 'xmark', 'sun.max', 'thermometer.medium', 'humidity', 'wifi.slash', 'wifi',
  'exclamationmark.triangle', 'arrow.right', 'moon', 'bubble.left', 'bell', 'leaf', 'target', 'mappin.and.ellipse',
  'calendar', 'person', 'slider.horizontal.3', 'lock', 'envelope', 'cpu', 'custom.sprout',
];

const semanticNames = [
  'settings', 'chevron-down', 'chevron-right', 'back', 'close', 'sparkle', 'water', 'humidity', 'light', 'temperature',
  'clock', 'history', 'check', 'plus', 'send', 'offline', 'wifi', 'alert', 'move', 'moon', 'chat', 'bell', 'leaf',
  'target', 'spot', 'calendar', 'person', 'sliders', 'lock', 'mail', 'cpu', 'sprout',
];

const legacySizes: Record<string, number> = {
  home: 24, activity: 24, clock: 24, chat: 24, leaf: 17, chevRight: 14, chevLeft: 22, chevDown: 14,
  bell: 22, plus: 22, droplet: 14, sun: 14, thermo: 14, droplets: 14, alert: 17, sliders: 17,
  check: 17, gear: 19, search: 16, settings: 15, user: 17, wifi: 18, cpu: 13, lock: 14, info: 12,
  sprout: 18, target: 17, camera: 14, calendar: 14, arrow: 16, sparkle: 13, updown: 14, mail: 17,
  trash: 17, refresh: 17, wifiOff: 17,
};

describe('registry', () => {
  it('has every semantic name', () => {
    expect(Object.keys(semanticIcons).sort()).toEqual([...semanticNames].sort());
  });

  it('keeps the 36 v0.1.0 names at their Figma sizes', () => {
    expect(Object.keys(legacyIcons).sort()).toEqual(Object.keys(legacySizes).sort());
    for (const [name, size] of Object.entries(legacySizes)) expect(iconSize(name as IconName)).toBe(size);
  });

  it('draws the same glyph for a name in both lists', () => {
    for (const name of Object.keys(semanticIcons)) {
      if (name in legacyIcons) expect(semanticIcons[name as keyof typeof semanticIcons]).toBe(legacyIcons[name as keyof typeof legacyIcons]);
    }
  });

  it('uses every glyph', () => {
    expect(new Set(Object.values(iconGlyph))).toEqual(new Set(Object.keys(glyphs)));
  });

  it.each(Object.keys(glyphs) as GlyphKey[])('glyph %s has its recorded size and tints with currentColor', (key) => {
    const size = key === 'gear' || Object.values<string>(semanticIcons).includes(key) ? 24 : glyphs[key].size;
    const root = draw(key);
    expect(root.props).toMatchObject({ width: size, height: size, viewBox: `0 0 ${size} ${size}` });
    expect(JSON.stringify(root.props.children)).toContain('currentColor');
  });

  it('maps every name to its web component', () => {
    for (const name of Object.keys(iconGlyph) as IconName[]) expect(icons[name]).toBe(glyphs[iconGlyph[name]].svg);
  });
});

describe('SF Symbols', () => {
  it('uses exactly the symbols of the Figma frame for the semantic names', () => {
    expect(Object.values(semanticSymbols).sort()).toEqual([...figmaSymbols].sort());
  });

  it('has a symbol for every name, and the same symbol for a name in both lists', () => {
    expect(Object.keys(sfSymbols).sort()).toEqual(Object.keys(iconGlyph).sort());
    for (const [name, symbol] of Object.entries(semanticSymbols)) expect(sfSymbols[name as IconName]).toBe(symbol);
  });

  it.each(Object.keys(semanticIcons) as SemanticIconName[])('%s uses the same Figma symbol on both platforms', (name) => {
    const key = semanticIcons[name];
    const web = element(WebIcon({ name }));
    const native = element(Icon({ name }));
    const source = fs.readFileSync(path.join(__dirname, '..', 'svg', key + '.svg'), 'utf8');
    const symbol = semanticSymbols[name];
    expect(source).toContain(`<g id="${symbol}">`);
    expect(source).toContain('<path ');
    expect(web.type).toBe(glyphs[key].svg);
    expect(web.props).toMatchObject({ width: iconSize(name), height: iconSize(name) });
    if (symbol === CUSTOM_SPROUT) {
      expect(native.type).toBe(web.type);
    } else {
      expect(native.type).toBe(SymbolView);
      expect(native.props).toMatchObject({ name: symbol, weight: 'medium', size: iconSize(name) });
    }
  });
});

describe('Icon on iOS', () => {
  it('renders the SF Symbol at medium weight, the Figma size and text/secondary', () => {
    const el = element(Icon({ name: 'water' }));
    expect(el.type).toBe(SymbolView);
    expect(el.props).toMatchObject({ name: 'drop', size: 14, weight: 'medium', tintColor: colors.text.secondary, accessible: false });
  });

  it('accepts size and colour', () => {
    const el = element(Icon({ name: 'settings', size: 22, color: colors.brand.sage }));
    expect(el.props).toMatchObject({ name: 'gearshape', size: 22, tintColor: colors.brand.sage });
  });

  it('draws custom.sprout with the project SVG', () => {
    expect(sfSymbols.sprout).toBe(CUSTOM_SPROUT);
    const el = element(Icon({ name: 'sprout', size: 24, color: colors.brand.sage }));
    expect(el.type).toBe(glyphs.sprout.svg);
    expect(el.props).toMatchObject({ width: 24, height: 24, color: colors.brand.sage });
  });
});

describe('Icon on web', () => {
  it('defaults to text/secondary at the Figma size', () => {
    const el = element(WebIcon({ name: 'home' }));
    expect(el.type).toBe(icons.home);
    expect(el.props.color).toBe(colors.text.secondary);
    expect(el.props.width).toBe(iconSize('home'));
  });

  it('draws the semantic name with the exported arrow.up glyph', () => {
    const el = element(WebIcon({ name: 'send', size: 16, color: colors.data.water }));
    expect(el.type).toBe(glyphs.arrowUp.svg);
    expect(el.props).toMatchObject({ width: 16, height: 16, color: colors.data.water });
  });
});
