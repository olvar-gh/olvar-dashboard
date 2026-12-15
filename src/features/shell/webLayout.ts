import { agentLayout, tierForWidth } from '@/theme';

export type AgentWebMode = 'phone' | 'column' | 'rail';

export type AgentWebLayout = {
  mode: AgentWebMode;
  pagePaddingX: number;
  headerHeight: number;
  columnWidth: number;
  railWidth: number;
  railGap: number;
  railTop: number;
};

const lg = agentLayout.lg;
const xl = agentLayout.xl;
const HEADER_HEIGHT = lg.dividerY;
const RAIL_GAP = lg.rail.x - (2 * lg.conversation.x + lg.conversation.width);

export function agentWebLayout(width: number): AgentWebLayout {
  const tier = tierForWidth(width);
  const base = {
    headerHeight: HEADER_HEIGHT,
    columnWidth: lg.conversation.width,
    railGap: RAIL_GAP,
    railTop: lg.rail.y,
  };
  if (tier === 'compact') {
    return { ...base, mode: 'phone', pagePaddingX: agentLayout.iphone.pageMargin, columnWidth: width, railWidth: 0 };
  }
  if (tier === 'md') return { ...base, mode: 'column', pagePaddingX: lg.header.x, railWidth: 0 };
  return { ...base, mode: 'rail', pagePaddingX: lg.header.x, railWidth: tier === 'xl' ? xl.rail.width : lg.rail.width };
}

export function columnLeft(width: number, layout: AgentWebLayout = agentWebLayout(width)): number {
  if (layout.mode === 'phone') return 0;
  const region = layout.mode === 'rail' ? width - layout.pagePaddingX - layout.railWidth - layout.railGap : width;
  return Math.max(0, (region - layout.columnWidth) / 2);
}
