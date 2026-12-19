import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Sport } from '../lib/sports';
import { withQuery } from './catalog';
import { apiGet, apiPost } from './client';
import type { PaymentOutcome } from './memberships';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';
export type Funding = 'FREE' | 'PASS' | 'PAYMENT';

export interface BookingSlot {
  id: string;
  startsAt: string;
  endsAt: string;
  /** The slot's current price until the booking is confirmed, the price fixed at confirmation afterwards. */
  priceMinor: number;
  hallId: string;
  hallName: string;
  centerName: string;
  sectionId: string | null;
  sectionName: string | null;
  sport: Sport;
  trainerName: string | null;
  /** False once the slot started or something above it was deactivated. */
  open: boolean;
}

export interface Booking {
  id: string;
  status: BookingStatus;
  cancelReason: 'USER' | 'EXPIRED' | null;
  createdAt: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  funding: Funding | null;
  membershipId: string | null;
  /** Loyalty points awarded at confirmation; null before. */
  pointsAwarded: number | null;
  slot: BookingSlot;
}

/** The API returns the booking history in pages of this size. */
export const BOOKING_PAGE_SIZE = 200;

// Cached under 'bookings' (never 'me'), so signing out or in as someone else drops it.
export const useMyBookings = (filters: { status?: string; offset?: string }) =>
  useQuery({
    queryKey: ['bookings', 'list', filters],
    queryFn: () => apiGet<Booking[]>(withQuery('/bookings/me', filters)),
  });

export const useBooking = (id: string) =>
  useQuery({ queryKey: ['bookings', 'detail', id], queryFn: () => apiGet<Booking>(`/bookings/${id}`) });

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slotId: string) => apiPost<Booking>('/bookings', { slotId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

export function useCancelBooking(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<Booking>(`/bookings/${id}/cancel`),
    onSuccess: (booking) => {
      queryClient.setQueryData(['bookings', 'detail', id], booking);
      return queryClient.invalidateQueries({ queryKey: ['bookings', 'list'] });
    },
    // 409: the booking changed elsewhere (cancelled in another tab, expired); show its real state.
    onError: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

export interface CheckoutInput {
  /** The price the customer saw in the quote; the server answers 409 if it is different now. */
  expectedPriceMinor?: number;
  /** Not needed for a free booking. */
  funding?: 'PASS' | 'PAYMENT';
  paymentOutcome?: PaymentOutcome;
}

export function useCheckout(id: string) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      ...['bookings', 'memberships', 'catalog', 'quotes', 'notifications'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      // The Loyalty page is usually not open: refetch it now, or it would show the old balance until its refetch ends.
      queryClient.invalidateQueries({ queryKey: ['loyalty'], refetchType: 'all' }),
    ]);
  return useMutation({
    mutationFn: (input: CheckoutInput) => apiPost<{ booking: Booking }>(`/bookings/${id}/checkout`, input),
    onSuccess: ({ booking }) => {
      queryClient.setQueryData(['bookings', 'detail', id], booking);
      return refresh();
    },
    // A decline (402) or a conflict (409, for example a changed price): show the booking, the pass
    // and the quote as they are now.
    onError: refresh,
  });
}
