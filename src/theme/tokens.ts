export const colors = {
  bg: { canvas: '#fafaf7', sidebar: '#f3f3ee' },
  surface: { card: '#ffffff' },
  border: { subtle: '#e6e6df' },
  text: { primary: '#1e2219', secondary: '#646a5c', tertiary: '#9a9f92' },
  brand: { olive: '#3b4630', sage: '#7d8a64', sageTint: '#eef1e7' },
  status: { good: '#4e9a44', warn: '#d99a2b', alert: '#d2544b', live: '#c7fd56' },
  data: {
    water: '#4a90c8',
    waterTint: '#eaf3fa',
    light: '#e2a82b',
    lightTint: '#fdf5e1',
    temp: '#e07a4f',
    tempTint: '#fcede5',
    humidity: '#5fa3a8',
    humidityTint: '#e6f2f2',
  },
} as const;

export const iosColors = {
  labelPrimary: '#000000',
  labelSecondary: '#3c3c4399',
  labelTertiary: '#3c3c434d',
  groupedBackgroundSecondary: '#ffffff',
  separatorNonOpaque: '#0000001f',
  fillTertiary: '#7676801f',
  fillVibrantTertiary: '#ededed',
  accentGreen: '#34c759',
  accentBlue: '#0088ff',
  accentYellow: '#ffcc00',
  accentOrange: '#ff8d28',
  accentTeal: '#00c3d0',
} as const;

export const liquidGlass = {
  opacity: 25,
  refraction: 70,
  frostRegular: 6,
  lightAngle: 0,
  splayRegular: 20,
  depthRegular: 30,
  dispersion: 20,
} as const;

export const radius = {
  card: 20,
  iconChip: 15,
  buttonSmall: 9,
  buttonLarge: 10,
  pill: 999,
} as const;

export const space = {
  cardPaddingX: 24,
  cardPaddingY: 20,
  cardHeaderGap: 16,
  cardTitleGap: 2,
  pageHeaderTitleGap: 6,
  pageHeaderControlsGap: 10,
  buttonPaddingX: 12,
  buttonSmallPaddingY: 7,
  buttonLargePaddingY: 11,
} as const;

export type FontFamilyName = 'Inter' | 'Fraunces';
export type FontWeight = 400 | 500 | 600 | 700;

export type TextStyleToken = {
  family: FontFamilyName;
  weight: FontWeight;
  size: number;
  lineHeight?: number;
  letterSpacing?: number;
  axes?: { SOFT: number; WONK: number };
};

const fraunces = { SOFT: 0, WONK: 1 } as const;

export const textStyles = {
  pageTitle: { family: 'Fraunces', weight: 600, size: 30, axes: fraunces },
  plantName: { family: 'Fraunces', weight: 600, size: 24, axes: fraunces },
  pageSubtitle: { family: 'Inter', weight: 400, size: 14 },
  cardTitle: { family: 'Inter', weight: 600, size: 16 },
  cardSubtitle: { family: 'Inter', weight: 400, size: 12 },
  sensorTitle: { family: 'Inter', weight: 600, size: 14 },
  value: { family: 'Inter', weight: 600, size: 34 },
  unit: { family: 'Inter', weight: 500, size: 14 },
  body: { family: 'Inter', weight: 400, size: 13 },
  label: { family: 'Inter', weight: 500, size: 13 },
  status: { family: 'Inter', weight: 500, size: 12 },
  meta: { family: 'Inter', weight: 400, size: 12 },
  chartLabel: { family: 'Inter', weight: 500, size: 10 },
  buttonSmall: { family: 'Inter', weight: 600, size: 12 },
  buttonLarge: { family: 'Inter', weight: 600, size: 14 },
  iosLargeTitle: { family: 'Inter', weight: 700, size: 34, lineHeight: 41, letterSpacing: 0.4 },
  iosTitle1: { family: 'Inter', weight: 700, size: 28, lineHeight: 34, letterSpacing: 0.38 },
  iosBody: { family: 'Inter', weight: 400, size: 17, lineHeight: 22, letterSpacing: -0.43 },
  iosSubheadline: { family: 'Inter', weight: 400, size: 15, lineHeight: 20, letterSpacing: -0.23 },
  iosSubheadlineEmphasized: { family: 'Inter', weight: 600, size: 15, lineHeight: 20, letterSpacing: -0.23 },
  iosFootnote: { family: 'Inter', weight: 400, size: 13, lineHeight: 18, letterSpacing: -0.08 },
  iosFootnoteEmphasized: { family: 'Inter', weight: 600, size: 13, lineHeight: 18, letterSpacing: -0.08 },
  iosCaption1: { family: 'Inter', weight: 400, size: 12, lineHeight: 16, letterSpacing: 0 },
  iosTabLabel: { family: 'Inter', weight: 600, size: 10, lineHeight: 12, letterSpacing: -0.1 },
  iosTitle3Emphasized: { family: 'Inter', weight: 600, size: 20, lineHeight: 25, letterSpacing: -0.45 },
  iosCaption1Emphasized: { family: 'Inter', weight: 600, size: 12, lineHeight: 16, letterSpacing: 0 },
} as const satisfies Record<string, TextStyleToken>;

export type TextStyleName = keyof typeof textStyles;

export type Mood =
  | 'thriving'
  | 'thirsty'
  | 'needs_light'
  | 'too_cold'
  | 'too_warm'
  | 'resting'
  | 'uneasy'
  | 'offline'
  | 'no_data';

export const moodColorToken = {
  thriving: 'status/good',
  thirsty: 'data/water',
  needs_light: 'data/light',
  too_cold: 'data/humidity',
  too_warm: 'data/temp',
  resting: 'brand/olive',
  uneasy: 'status/warn',
  offline: 'text/tertiary',
  no_data: 'text/tertiary',
} as const satisfies Record<Mood, string>;

export const moodColors: Record<Mood, string> = {
  thriving: colors.status.good,
  thirsty: colors.data.water,
  needs_light: colors.data.light,
  too_cold: colors.data.humidity,
  too_warm: colors.data.temp,
  resting: colors.brand.olive,
  uneasy: colors.status.warn,
  offline: colors.text.tertiary,
  no_data: colors.text.tertiary,
};

export const spacing = { xs: 8, sm: 12, md: 16, lg: 24 } as const;

export const agentRadius = {
  card: 20,
  widget: 20,
  careCard: 20,
  readingCard: 20,
  popover: 20,
  bubble: 20,
  bubbleTail: 6,
  pill: 999,
  iosListCard: 26,
  pushNotification: 24,
  drawer: 24,
  appIcon: 9,
} as const;

export type ShadowLayer = { x: number; y: number; blur: number; color: string };

export const elevation = {
  floating: [
    { x: 0, y: 1, blur: 2, color: '#1e22190f' },
    { x: 0, y: 8, blur: 24, color: '#1e22191a' },
  ],
  sheet: [{ x: 0, y: -4, blur: 32, color: '#1e221929' }],
  iconButtonWeb: [{ x: 0, y: 2, blur: 10, color: '#1e22190f' }],
  cardHover: [{ x: 0, y: 12, blur: 28, color: '#1e22191f' }],
} as const satisfies Record<string, readonly ShadowLayer[]>;

export function boxShadow(layers: readonly ShadowLayer[]): string {
  return layers.map((l) => `${l.x}px ${l.y}px ${l.blur}px 0px ${l.color}`).join(', ');
}
