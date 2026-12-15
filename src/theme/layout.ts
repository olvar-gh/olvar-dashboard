import layoutJson from '../../design/layout.json';

export type Tier = 'compact' | 'md' | 'lg' | 'xl';

export const tierOrder: readonly Tier[] = ['compact', 'md', 'lg', 'xl'];

export type TierLayout = {
  minWidth: number;
  sidebarWidth: number;
  paddingX: number;
  paddingTop: number;
  contentMaxWidth: number | null;
};

export type ScreenLayout = {
  page: {
    headerHeight: number;
    headerToContent: number;
    headerToFilterBar: number;
    filterBarHeight: number;
    filterBarToContent: number;
  };
  home: {
    plantCardWidth: number;
    plantCardMinHeight: number;
    columnGap: number;
    sensorGridGap: number;
    sensorCardMinHeight: number;
    rowGap: number;
    bottomCardMinHeight: number;
  };
  sensors: { columnGap: number; rowGap: number; cardMinHeight: number; chartHeight: number };
  timeline: { sideColumnWidth: number; columnGap: number; rowGap: number };
  chat: {
    columns: 2 | 3;
    conversationsWidth: number | null;
    contextWidth: number | null;
    sideColumnWidth: number | null;
    columnGap: number;
    chatMinHeight: number;
  };
  settings: { navWidth: number; columnGap: number; paneMaxWidth: number | null; sectionGap: number };
  calibrationModal: { width: number };
  signIn: { brandPanelWidth: number; formWidth: number };
};

export const tiers: Record<Tier, TierLayout> = layoutJson.tiers;

export const frames: Record<'xl' | 'lg', { width: number; height: number }> = layoutJson.frames;

export const screens = layoutJson.screens as Record<'xl' | 'lg', ScreenLayout>;

export function tierForWidth(width: number): Tier {
  for (let i = tierOrder.length - 1; i > 0; i--) {
    const tier = tierOrder[i];
    if (width >= tiers[tier].minWidth) return tier;
  }
  return 'compact';
}

export function contentWidth(viewportWidth: number, tier: Tier = tierForWidth(viewportWidth)): number {
  const t = tiers[tier];
  const available = Math.max(0, viewportWidth - t.sidebarWidth - 2 * t.paddingX);
  return t.contentMaxWidth === null ? available : Math.min(available, t.contentMaxWidth);
}

export function screenLayout(tier: Tier): ScreenLayout {
  return tier === 'xl' ? screens.xl : screens.lg;
}

type Box = { x: number; y: number; width: number; height: number };

export type AgentLayout = {
  iphone: {
    width: number;
    pageMargin: number;
    header: Box;
    widgetRow: { y: number; gap: number; height: number; pillWidths: { mood: number; care: number; insight: number } };
    conversation: { top: number; padding: number; gap: number };
    composer: { width: number; height: number; y: number; padding: number };
    fade: { topMin: number; topMax: number; bottom: number };
    bubbleMaxWidth: number;
    avatarSize: number;
    avatarGap: number;
  };
  lg: {
    width: number;
    header: Box;
    dividerY: number;
    conversation: { x: number; width: number; paddingX: number; paddingY: number };
    composer: Box;
    rail: { x: number; y: number; width: number; gap: number };
    drawer: { x: number; width: number; padding: number; gap: number; scrim: number };
    logCarePopover: { width: number; height: number; radius: number; padding: number; gap: number };
    bubbleMaxWidth: number;
    avatarSize: number;
    avatarGap: number;
    banner: { top: number; right: number; width: number };
  };
  xl: {
    width: number;
    conversation: { x: number; width: number };
    rail: { x: number; y: number; width: number; gap: number; moodCardHeight: number; cardHeight: number };
  };
};

export const agentLayout: AgentLayout = layoutJson.agent;
