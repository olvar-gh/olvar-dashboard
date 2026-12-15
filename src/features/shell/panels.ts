export const panelNames = ['mood', 'care', 'log-care', 'insight', 'profile', 'pairing'] as const;

export type PanelName = (typeof panelNames)[number];

export type PanelParams = Readonly<Record<string, string>>;

export type PanelPresentation = 'sheet' | 'page' | 'drawer' | 'popover' | 'bottom-sheet';

export type PanelProps = {
  onClose: () => void;
  params: PanelParams;
  presentation: PanelPresentation;
};

export type AnchorRect = { x: number; y: number; width: number; height: number };

export type PanelOpenOptions = { params?: PanelParams; anchor?: AnchorRect | null };

export type PanelControl = {
  current: PanelName | null;
  params: PanelParams;
  open: (panel: PanelName, options?: PanelOpenOptions) => void;
  close: () => void;
};

export const panelParamKeys: Readonly<Record<PanelName, readonly string[]>> = {
  mood: [],
  care: [],
  'log-care': [],
  insight: ['insight'],
  profile: [],
  pairing: [],
};

export const PANEL_QUERY_KEY = 'panel';

export function isPanelName(value: unknown): value is PanelName {
  return typeof value === 'string' && (panelNames as readonly string[]).includes(value);
}

export function panelFromPathname(pathname: string): PanelName | null {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length !== 1) return null;
  return isPanelName(segments[0]) ? segments[0] : null;
}

export function panelParamsFrom(panel: PanelName | null, query: Readonly<Record<string, unknown>>): PanelParams {
  if (!panel) return {};
  const entries = panelParamKeys[panel]
    .map((key) => [key, query[key]] as const)
    .filter((entry): entry is readonly [string, string] => typeof entry[1] === 'string' && entry[1] !== '');
  return Object.fromEntries(entries);
}

export function allPanelParamKeys(): string[] {
  return [PANEL_QUERY_KEY, ...new Set(Object.values(panelParamKeys).flat())];
}

export function clearedPanelParams(): Record<string, undefined> {
  return Object.fromEntries(allPanelParamKeys().map((key) => [key, undefined]));
}

export function webPresentation(panel: PanelName, phoneWidth: boolean): PanelPresentation {
  if (phoneWidth) return 'bottom-sheet';
  return panel === 'log-care' ? 'popover' : 'drawer';
}

export type SheetDetents = readonly number[];

export const iosPresentation: Readonly<Record<PanelName, { kind: 'sheet'; detents: SheetDetents } | { kind: 'page' }>> = {
  mood: { kind: 'sheet', detents: [1] },
  care: { kind: 'sheet', detents: [1] },
  'log-care': { kind: 'sheet', detents: [0.5, 1] },
  insight: { kind: 'sheet', detents: [0.5, 1] },
  pairing: { kind: 'sheet', detents: [0.5, 1] },
  profile: { kind: 'page' },
};

export const deepLinkPanels: readonly PanelName[] = ['mood', 'care'];
