import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { withQuery, type Center, type Hall, type Section, type Slot, type SlotFilters, type Trainer } from './catalog';
import type { UserProfile } from './auth';
import type { Booking } from './bookings';
import { apiGet, apiPatch, apiPost } from './client';
import type { LoyaltyTier } from './loyalty';
import type { MembershipPlan, MembershipType, PassState } from './memberships';
import type { Promotion } from './offers';

const adminList = <T>(name: string, path: string) => ({
  queryKey: ['admin', name],
  queryFn: () => apiGet<T>(path),
});

export const useAdminCenters = () => useQuery(adminList<Center[]>('centers', '/admin/centers'));
export const useAdminHalls = () => useQuery(adminList<Hall[]>('halls', '/admin/halls'));
export const useAdminTrainers = () => useQuery(adminList<Trainer[]>('trainers', '/admin/trainers'));
export const useAdminSections = () => useQuery(adminList<Section[]>('sections', '/admin/sections'));
export const useAdminPlans = () => useQuery(adminList<MembershipPlan[]>('plans', '/admin/membership-plans'));
export const useAdminPromotions = () => useQuery(adminList<Promotion[]>('promotions', '/admin/promotions'));
export const useAdminSlots = (filters: SlotFilters) =>
  useQuery({
    queryKey: ['admin', 'slots', filters],
    queryFn: () => apiGet<Slot[]>(withQuery('/admin/slots', { ...filters })),
  });

/** The admin user and booking lists are returned in pages of this size. */
export const ADMIN_PAGE_SIZE = 50;

/** Index of the last page of a list with `total` rows (0 for an empty list). */
export const lastPage = (total: number) => Math.max(0, Math.ceil(total / ADMIN_PAGE_SIZE) - 1);

export interface AdminPage<T> {
  items: T[];
  /** Every row that matches the filters, not only this page. */
  total: number;
}

export interface CustomerFilters {
  search?: string;
  role?: string;
  tier?: string;
  offset?: string;
}

export const useAdminCustomers = (filters: CustomerFilters) =>
  useQuery({
    queryKey: ['admin', 'customers', filters],
    queryFn: () => apiGet<AdminPage<UserProfile>>(withQuery('/admin/users', { ...filters })),
    // The previous page stays on screen while the next one loads.
    placeholderData: keepPreviousData,
  });

export interface AdminBooking extends Booking {
  customer: { id: string; name: string; email: string; loyaltyTier: LoyaltyTier };
}

export interface AdminPayment {
  id: string;
  amountMinor: number;
  currency: string;
  status: 'SUCCEEDED' | 'DECLINED';
  providerRef: string;
  createdAt: string;
}

export interface AdminBookingDetail extends AdminBooking {
  payments: AdminPayment[];
  pass: {
    id: string;
    planName: string;
    type: MembershipType;
    state: PassState;
    expiresAt: string;
    remainingVisits: number | null;
    cancelledAt: string | null;
  } | null;
  bonus: { points: number; tier: LoyaltyTier; awardedAt: string } | null;
}

export interface BookingFilters {
  status?: string;
  userId?: string;
  search?: string;
  from?: string;
  to?: string;
  offset?: string;
}

export const useAdminBookings = (filters: BookingFilters, enabled = true) =>
  useQuery({
    queryKey: ['admin', 'bookings', 'list', filters],
    queryFn: () => apiGet<AdminPage<AdminBooking>>(withQuery('/admin/bookings', { ...filters })),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useAdminBooking = (id: string) =>
  useQuery({
    queryKey: ['admin', 'bookings', 'detail', id],
    queryFn: () => apiGet<AdminBookingDetail>(`/admin/bookings/${id}`),
  });

function useInvalidateCatalog() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin'] }),
      queryClient.invalidateQueries({ queryKey: ['catalog'] }),
      queryClient.invalidateQueries({ queryKey: ['plans'] }),
      queryClient.invalidateQueries({ queryKey: ['offers'] }),
    ]);
}

export function useAdminCreate<T>(path: string) {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: (body: unknown) => apiPost<T>(path, body),
    onSuccess: invalidate,
  });
}

export function useAdminUpdate<T>(path: string) {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: Record<string, unknown> }) =>
      apiPatch<T>(`${path}/${id}`, changes),
    onSuccess: invalidate,
  });
}

/** Announces a section or promotion once: the server notifies the matching customers. */
export function useAdminPublish(path: string) {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: (id: string) => apiPost<unknown>(`${path}/${id}/publish`),
    onSuccess: invalidate,
    // A repeated announcement answers 409: show the list as it is now.
    onError: invalidate,
  });
}
