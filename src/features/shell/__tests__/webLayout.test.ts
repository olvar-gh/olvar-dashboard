import { agentWebLayout, columnLeft } from '../webLayout';

describe('agent web layout', () => {
  it('matches the Desktop 1920 frame: rail 360 at x 1528, column at x 376', () => {
    const layout = agentWebLayout(1920);
    expect(layout.mode).toBe('rail');
    expect(layout.railWidth).toBe(360);
    expect(1920 - layout.pagePaddingX - layout.railWidth).toBe(1528);
    expect(columnLeft(1920)).toBe(376);
  });

  it('matches the Desktop 1512 frame: rail 340 at x 1140, column at x 182', () => {
    const layout = agentWebLayout(1512);
    expect(layout.mode).toBe('rail');
    expect(layout.railWidth).toBe(340);
    expect(1512 - layout.pagePaddingX - layout.railWidth).toBe(1140);
    expect(columnLeft(1512)).toBe(182);
    expect(layout.headerHeight).toBe(88);
    expect(layout.railTop).toBe(113);
  });

  it('centres the column with the widget pills between 768 and 1279', () => {
    const layout = agentWebLayout(1024);
    expect(layout.mode).toBe('column');
    expect(layout.railWidth).toBe(0);
    expect(columnLeft(1024)).toBe((1024 - 752) / 2);
  });

  it('follows the iPhone layout below 768', () => {
    const layout = agentWebLayout(402);
    expect(layout.mode).toBe('phone');
    expect(layout.pagePaddingX).toBe(16);
    expect(layout.columnWidth).toBe(402);
    expect(columnLeft(402)).toBe(0);
  });
});
