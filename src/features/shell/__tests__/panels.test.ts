import {
  clearedPanelParams,
  iosPresentation,
  isPanelName,
  panelFromPathname,
  panelNames,
  panelParamsFrom,
  webPresentation,
} from '../panels';
import { panelHref as webPanelHref } from '../panelHref.web';

describe('panels', () => {
  it('knows every panel by name', () => {
    expect(panelNames).toEqual(['mood', 'care', 'log-care', 'insight', 'profile', 'pairing']);
    expect(isPanelName('mood')).toBe(true);
    expect(isPanelName('sensors')).toBe(false);
    expect(isPanelName(undefined)).toBe(false);
  });

  it.each([
    ['/mood', 'mood'],
    ['/log-care', 'log-care'],
    ['/profile', 'profile'],
    ['/', null],
    ['/settings', null],
    ['/settings/mood', null],
  ])('reads the iOS panel of %s', (pathname, panel) => {
    expect(panelFromPathname(pathname)).toBe(panel);
  });

  it('keeps only the params a panel declares', () => {
    expect(panelParamsFrom('insight', { insight: '12', scenario: 'thirsty' })).toEqual({ insight: '12' });
    expect(panelParamsFrom('mood', { insight: '12' })).toEqual({});
    expect(panelParamsFrom(null, { insight: '12' })).toEqual({});
    expect(panelParamsFrom('insight', { insight: ['1', '2'] })).toEqual({});
  });

  it('clears every panel param from the URL', () => {
    expect(clearedPanelParams()).toEqual({ panel: undefined, insight: undefined });
  });

  it('uses drawers and the log care popover on desktop web, bottom sheets at phone width', () => {
    expect(webPresentation('mood', false)).toBe('drawer');
    expect(webPresentation('profile', false)).toBe('drawer');
    expect(webPresentation('log-care', false)).toBe('popover');
    expect(webPresentation('log-care', true)).toBe('bottom-sheet');
    expect(webPresentation('care', true)).toBe('bottom-sheet');
  });

  it('uses large sheets for Mood and Care, a medium one for Log care and a pushed page for the profile on iOS', () => {
    expect(iosPresentation.mood).toEqual({ kind: 'sheet', detents: [1] });
    expect(iosPresentation.care).toEqual({ kind: 'sheet', detents: [1] });
    expect(iosPresentation['log-care']).toEqual({ kind: 'sheet', detents: [0.5, 1] });
    expect(iosPresentation.profile).toEqual({ kind: 'page' });
  });

  it('builds a query on web', () => {
    expect(webPanelHref('insight', { params: { insight: '3' } })).toEqual({ pathname: '/', params: { insight: '3', panel: 'insight' } });
  });
});
