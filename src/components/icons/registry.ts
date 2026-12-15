import type { ComponentType } from 'react';
import type { SvgProps } from 'react-native-svg';

import Activity from './generated/Activity';
import Alert from './generated/Alert';
import Arrow from './generated/Arrow';
import ArrowRight from './generated/ArrowRight';
import ArrowUp from './generated/ArrowUp';
import Bell from './generated/Bell';
import Calendar from './generated/Calendar';
import Camera from './generated/Camera';
import Chat from './generated/Chat';
import Check from './generated/Check';
import ChevDown from './generated/ChevDown';
import ChevLeft from './generated/ChevLeft';
import ChevRight from './generated/ChevRight';
import Clock from './generated/Clock';
import Close from './generated/Close';
import Cpu from './generated/Cpu';
import Droplet from './generated/Droplet';
import Droplets from './generated/Droplets';
import History from './generated/History';
import Home from './generated/Home';
import Info from './generated/Info';
import Leaf from './generated/Leaf';
import Lock from './generated/Lock';
import Mail from './generated/Mail';
import Moon from './generated/Moon';
import Plus from './generated/Plus';
import Refresh from './generated/Refresh';
import Search from './generated/Search';
import Settings from './generated/Settings';
import Sliders from './generated/Sliders';
import Sparkle from './generated/Sparkle';
import Spot from './generated/Spot';
import Sprout from './generated/Sprout';
import Sun from './generated/Sun';
import Target from './generated/Target';
import Thermo from './generated/Thermo';
import Trash from './generated/Trash';
import Updown from './generated/Updown';
import User from './generated/User';
import Wifi from './generated/Wifi';
import WifiOff from './generated/WifiOff';

type Glyph = { svg: ComponentType<SvgProps>; size: number };

export const glyphs = {
  activity: { svg: Activity, size: 24 },
  alert: { svg: Alert, size: 17 },
  arrow: { svg: Arrow, size: 16 },
  arrowRight: { svg: ArrowRight, size: 16 },
  arrowUp: { svg: ArrowUp, size: 16 },
  bell: { svg: Bell, size: 22 },
  calendar: { svg: Calendar, size: 14 },
  camera: { svg: Camera, size: 14 },
  chat: { svg: Chat, size: 24 },
  check: { svg: Check, size: 17 },
  chevDown: { svg: ChevDown, size: 14 },
  chevLeft: { svg: ChevLeft, size: 22 },
  chevRight: { svg: ChevRight, size: 14 },
  clock: { svg: Clock, size: 24 },
  close: { svg: Close, size: 16 },
  cpu: { svg: Cpu, size: 13 },
  droplet: { svg: Droplet, size: 14 },
  droplets: { svg: Droplets, size: 14 },
  gear: { svg: Settings, size: 19 },
  history: { svg: History, size: 17 },
  home: { svg: Home, size: 24 },
  info: { svg: Info, size: 12 },
  leaf: { svg: Leaf, size: 17 },
  lock: { svg: Lock, size: 14 },
  mail: { svg: Mail, size: 17 },
  moon: { svg: Moon, size: 14 },
  plus: { svg: Plus, size: 22 },
  refresh: { svg: Refresh, size: 17 },
  search: { svg: Search, size: 16 },
  settings: { svg: Settings, size: 15 },
  sliders: { svg: Sliders, size: 17 },
  sparkle: { svg: Sparkle, size: 13 },
  spot: { svg: Spot, size: 14 },
  sprout: { svg: Sprout, size: 18 },
  sun: { svg: Sun, size: 14 },
  target: { svg: Target, size: 17 },
  thermo: { svg: Thermo, size: 14 },
  trash: { svg: Trash, size: 17 },
  updown: { svg: Updown, size: 14 },
  user: { svg: User, size: 17 },
  wifi: { svg: Wifi, size: 18 },
  wifiOff: { svg: WifiOff, size: 17 },
} as const satisfies Record<string, Glyph>;

export type GlyphKey = keyof typeof glyphs;

export const semanticIcons = {
  settings: 'settings',
  'chevron-down': 'chevDown',
  'chevron-right': 'chevRight',
  back: 'chevLeft',
  close: 'close',
  sparkle: 'sparkle',
  water: 'droplet',
  humidity: 'droplets',
  light: 'sun',
  temperature: 'thermo',
  clock: 'clock',
  history: 'history',
  check: 'check',
  plus: 'plus',
  send: 'arrowUp',
  offline: 'wifiOff',
  wifi: 'wifi',
  alert: 'alert',
  move: 'arrowRight',
  moon: 'moon',
  chat: 'chat',
  bell: 'bell',
  leaf: 'leaf',
  target: 'target',
  spot: 'spot',
  calendar: 'calendar',
  person: 'user',
  sliders: 'sliders',
  lock: 'lock',
  mail: 'mail',
  cpu: 'cpu',
  sprout: 'sprout',
} as const satisfies Record<string, GlyphKey>;

export const legacyIcons = {
  activity: 'activity',
  alert: 'alert',
  arrow: 'arrow',
  bell: 'bell',
  calendar: 'calendar',
  camera: 'camera',
  chat: 'chat',
  check: 'check',
  chevDown: 'chevDown',
  chevLeft: 'chevLeft',
  chevRight: 'chevRight',
  clock: 'clock',
  cpu: 'cpu',
  droplet: 'droplet',
  droplets: 'droplets',
  gear: 'gear',
  home: 'home',
  info: 'info',
  leaf: 'leaf',
  lock: 'lock',
  mail: 'mail',
  plus: 'plus',
  refresh: 'refresh',
  search: 'search',
  settings: 'settings',
  sliders: 'sliders',
  sparkle: 'sparkle',
  sprout: 'sprout',
  sun: 'sun',
  target: 'target',
  thermo: 'thermo',
  trash: 'trash',
  updown: 'updown',
  user: 'user',
  wifi: 'wifi',
  wifiOff: 'wifiOff',
} as const satisfies Record<string, GlyphKey>;

export type SemanticIconName = keyof typeof semanticIcons;
export type LegacyIconName = keyof typeof legacyIcons;
export type IconName = SemanticIconName | LegacyIconName;

export const iconGlyph: Record<IconName, GlyphKey> = { ...legacyIcons, ...semanticIcons };

export const icons = Object.fromEntries(
  Object.entries(iconGlyph).map(([name, key]) => [name, glyphs[key].svg]),
) as Record<IconName, ComponentType<SvgProps>>;

export function iconSize(name: IconName): number {
  return glyphs[iconGlyph[name]].size;
}
