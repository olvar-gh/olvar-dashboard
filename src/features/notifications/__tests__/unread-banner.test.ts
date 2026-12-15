import { act, renderHook } from '@testing-library/react-native';

import { announceBanner, bannerTarget, dismissBanner, resetBanners, useBanner, wasAnnounced, type Banner } from '../banner';
import { badgeCount, documentTitle, headerStatus, stillUnread, unreadCandidate } from '../unread';

const messages = [
  { id: 4, role: 'plant', content: 'Good morning' },
  { id: 5, role: 'user', content: 'Morning!' },
  { id: 6, role: 'plant', content: 'My soil is nicely moist again.' },
  { id: 7, role: 'plant', content: 'I dry faster on bright days.' },
  { id: 8, role: 'event', content: 'Watered, 18:05' },
];

function bannerOf(input: Partial<Banner> = {}): Omit<Banner, 'key'> {
  return { messageId: 7, title: 'Sparks', body: 'I dry faster on bright days.', scrollTo: 6, ...input };
}

describe('unread state', () => {
  it('announces the newest unread plant message and scrolls to the first unread one', () => {
    const unread = { unread_count: 2, last_read_id: 5, first_unread_id: 6 };
    expect(unreadCandidate(unread, messages)).toEqual({ messageId: 7, body: 'I dry faster on bright days.', firstUnreadId: 6 });
  });

  it('has nothing to announce when everything is read or the message is not loaded', () => {
    expect(unreadCandidate({ unread_count: 0, last_read_id: 8, first_unread_id: null }, messages)).toBeNull();
    expect(unreadCandidate(undefined, messages)).toBeNull();
    expect(unreadCandidate({ unread_count: 1, last_read_id: 7, first_unread_id: 9 }, messages)).toBeNull();
    expect(unreadCandidate({ unread_count: 1, last_read_id: null, first_unread_id: null }, undefined)).toBeNull();
  });

  it('knows when a message was read while the banner waited', () => {
    expect(stillUnread({ unread_count: 2, last_read_id: 5 }, 7)).toBe(true);
    expect(stillUnread({ unread_count: 0, last_read_id: 7 }, 7)).toBe(false);
    expect(stillUnread(undefined, 7)).toBe(false);
  });

  it('shows the unread count in the header, the tab title and the badge, and clears them at zero', () => {
    expect(headerStatus('Feeling great', 2)).toBe('2 new messages');
    expect(headerStatus('Feeling great', 1)).toBe('1 new message');
    expect(headerStatus('Feeling great', 0)).toBe('Feeling great');
    expect(documentTitle('Olvar', 2)).toBe('(2) Olvar');
    expect(documentTitle('Olvar', 0)).toBe('Olvar');
    expect(badgeCount(3)).toBe(3);
    expect(badgeCount(undefined)).toBe(0);
    expect(badgeCount(-1)).toBe(0);
    expect(badgeCount(Number.NaN)).toBe(0);
  });
});

describe('banner store', () => {
  beforeEach(() => resetBanners());

  it('announces each message once', () => {
    expect(announceBanner(bannerOf())).toBe(true);
    expect(wasAnnounced(7)).toBe(true);
    dismissBanner();
    expect(announceBanner(bannerOf())).toBe(false);
  });

  it('updates the text of the visible banner in place, keeping one banner', async () => {
    const hook = await renderHook(() => useBanner());
    await act(async () => {
      announceBanner(bannerOf({ messageId: 6, body: 'first' }));
    });
    const first = hook.result.current;
    await act(async () => {
      announceBanner(bannerOf({ messageId: 7, body: 'second' }));
    });
    expect(hook.result.current).toMatchObject({ body: 'second', key: first?.key });
    await act(async () => dismissBanner());
    expect(hook.result.current).toBeNull();
    await act(async () => {
      announceBanner(bannerOf({ messageId: 9, body: 'third' }));
    });
    expect(hook.result.current?.key).not.toBe(first?.key);
  });

  it('always shows messages that are not tied to a chat message, like failures', () => {
    expect(announceBanner(bannerOf({ messageId: null, body: 'That did not log.' }))).toBe(true);
    expect(announceBanner(bannerOf({ messageId: null, body: 'That did not log.' }))).toBe(true);
  });

  it('opens the chat at the unread divider for messages, and at the message for failures', () => {
    const message = { ...bannerOf(), key: 'b' };
    expect(bannerTarget(message, 6)).toBe(6);
    expect(bannerTarget({ ...message, scrollTo: 7 }, null)).toBe(7);
    expect(bannerTarget({ ...message, messageId: null, scrollTo: 130 }, 6)).toBe(130);
  });
});
