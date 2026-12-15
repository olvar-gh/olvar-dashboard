import { unreadLabel } from '@/components/agent';
import type { ChatMessageRow, ChatUnread } from '@/data';

export const UNREAD_BANNER_GRACE_MS = 1200;

export type UnreadCandidate = { messageId: number; body: string; firstUnreadId: number };

export function unreadCandidate(
  unread: Pick<ChatUnread, 'unread_count' | 'last_read_id' | 'first_unread_id'> | undefined,
  messages: readonly Pick<ChatMessageRow, 'id' | 'role' | 'content'>[] | undefined,
): UnreadCandidate | null {
  if (!unread || unread.unread_count <= 0) return null;
  const lastRead = unread.last_read_id ?? 0;
  const newest = messages?.findLast((message) => message.role === 'plant' && message.id > lastRead);
  if (!newest) return null;
  return { messageId: newest.id, body: newest.content, firstUnreadId: unread.first_unread_id ?? newest.id };
}

export function stillUnread(unread: Pick<ChatUnread, 'unread_count' | 'last_read_id'> | undefined, messageId: number): boolean {
  if (!unread || unread.unread_count <= 0) return false;
  return messageId > (unread.last_read_id ?? 0);
}

export function headerStatus(status: string, unreadCount: number): string {
  return unreadCount > 0 ? unreadLabel(unreadCount) : status;
}

export function documentTitle(base: string, unreadCount: number): string {
  return unreadCount > 0 ? `(${unreadCount}) ${base}` : base;
}

export function badgeCount(unreadCount: number | undefined): number {
  if (!unreadCount || !Number.isFinite(unreadCount)) return 0;
  return Math.max(0, Math.floor(unreadCount));
}
