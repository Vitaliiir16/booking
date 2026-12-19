import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { withQuery } from './catalog';
import { apiGet, apiPatch, apiPost } from './client';

export interface AppNotification {
  id: string;
  type: 'BOOKING_CONFIRMED' | 'BONUS_AWARDED' | 'REMINDER' | 'NEW_SECTION' | 'PROMOTION';
  title: string;
  message: string;
  /** An application path such as /bookings/<id>, or null. */
  link: string | null;
  /** Null while unread. */
  readAt: string | null;
  createdAt: string;
}

/** The API returns the notifications in pages of this size. */
export const NOTIFICATION_PAGE_SIZE = 200;
const UNREAD_POLL_MS = 60_000;

// Cached under 'notifications' (never 'me'), so signing out or in as someone else drops it.
export const useNotifications = (offset: number, unreadOnly: boolean) =>
  useQuery({
    queryKey: ['notifications', 'list', { offset, unreadOnly }],
    queryFn: () =>
      apiGet<AppNotification[]>(
        withQuery('/notifications', {
          offset: offset ? String(offset) : undefined,
          unread: unreadOnly ? 'true' : undefined,
        }),
      ),
  });

/**
 * Polled once a minute (not while the tab is hidden) for the count in the navigation. When
 * the count changes, the cached lists are refetched too, so an open Notifications page
 * always matches the number in the navigation.
 */
export function useUnreadCount(enabled: boolean) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => apiGet<{ count: number }>('/notifications/unread-count'),
    enabled,
    refetchInterval: UNREAD_POLL_MS,
    select: (data) => data.count,
  });
  const lastCount = useRef<number>(undefined);
  useEffect(() => {
    if (query.data === undefined) return;
    if (lastCount.current !== undefined && lastCount.current !== query.data)
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'list'] });
    lastCount.current = query.data;
  }, [query.data, queryClient]);
  return query;
}

function useRefreshNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
}

export function useMarkRead() {
  const refresh = useRefreshNotifications();
  return useMutation({
    mutationFn: (id: string) => apiPatch<AppNotification>(`/notifications/${id}/read`, {}),
    onSuccess: refresh,
  });
}

export function useMarkAllRead() {
  const refresh = useRefreshNotifications();
  return useMutation({
    mutationFn: () => apiPost<{ updated: number }>('/notifications/read-all'),
    onSuccess: refresh,
  });
}
