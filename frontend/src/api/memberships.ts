import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from './client';

export type MembershipType = 'SINGLE' | 'MONTHLY' | 'CORPORATE';
export type PassState = 'ACTIVE' | 'USED_UP' | 'EXPIRED' | 'CANCELLED';
/** The customer picks how the simulated payment ends; there are no card details. */
export type PaymentOutcome = 'APPROVE' | 'DECLINE';

export interface MembershipPlan {
  id: string;
  name: string;
  type: MembershipType;
  priceMinor: number;
  validDays: number;
  /** Null means unlimited. */
  visitLimit: number | null;
  active: boolean;
}

export interface Membership {
  id: string;
  planName: string;
  type: MembershipType;
  companyName: string | null;
  startsAt: string;
  expiresAt: string;
  /** Null means unlimited. */
  remainingVisits: number | null;
  state: PassState;
  pricePaidMinor: number;
  createdAt: string;
  cancelledAt: string | null;
}

export const MEMBERSHIP_TYPES = [
  { value: 'SINGLE', label: 'Single visit' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'CORPORATE', label: 'Corporate' },
] as const;

export const PASS_STATE_LABEL: Record<PassState, string> = {
  ACTIVE: 'Active',
  USED_UP: 'Used up',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
};

export const usePlans = () =>
  useQuery({ queryKey: ['plans'], queryFn: () => apiGet<MembershipPlan[]>('/membership-plans') });

// Cached under 'memberships' (never 'me'), so signing out or in as someone else drops it.
export const useMyMemberships = () =>
  useQuery({ queryKey: ['memberships', 'list'], queryFn: () => apiGet<Membership[]>('/memberships/me') });

export function useBuyMembership() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { planId: string; paymentOutcome: PaymentOutcome; companyName?: string }) =>
      apiPost<{ membership: Membership }>('/memberships', input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['memberships'] }),
  });
}

export function useCancelMembership(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<Membership>(`/memberships/${id}/cancel`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['memberships'] }),
  });
}

/** A pass that can pay for a visit that starts at `visitStart`. */
export function passCovering(passes: Membership[] | undefined, visitStart: string): Membership | undefined {
  return passes?.find((pass) => pass.state === 'ACTIVE' && new Date(pass.expiresAt) > new Date(visitStart));
}
