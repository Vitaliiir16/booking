import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { withQuery } from './catalog';
import { apiGet, apiPatch } from './client';

export type LoyaltyTier = 'STANDARD' | 'PREMIUM' | 'CORPORATE';

export const LOYALTY_TIERS: readonly { value: LoyaltyTier; label: string }[] = [
  { value: 'STANDARD', label: 'Standard' },
  { value: 'PREMIUM', label: 'Premium' },
  { value: 'CORPORATE', label: 'Corporate' },
];

export const tierName = (tier: LoyaltyTier) => LOYALTY_TIERS.find((option) => option.value === tier)?.label ?? tier;

export interface TierInfo {
  tier: LoyaltyTier;
  bonusPoints: number;
  privilege: string;
}

export interface LoyaltySummary {
  tier: LoyaltyTier;
  balance: number;
  tiers: TierInfo[];
}

export interface LoyaltyEntry {
  id: string;
  bookingId: string;
  points: number;
  tier: LoyaltyTier;
  createdAt: string;
  slotStartsAt: string;
  sectionName: string | null;
  hallName: string;
}

/** What checkout would charge and award for a pending booking; the server prices it again at checkout. */
export interface Quote {
  tier: LoyaltyTier;
  basePriceMinor: number;
  priceMinor: number;
  discountMinor: number;
  pointsAwarded: number;
}

/** The API returns the awards in pages of this size. */
export const LOYALTY_PAGE_SIZE = 200;

// Cached under 'loyalty' and 'quotes' (never 'me'), so signing out or in as someone else drops them.
export const useLoyalty = () => useQuery({ queryKey: ['loyalty', 'summary'], queryFn: () => apiGet<LoyaltySummary>('/loyalty/me') });

export const useLoyaltyEntries = (offset: number) =>
  useQuery({
    queryKey: ['loyalty', 'entries', offset],
    queryFn: () => apiGet<LoyaltyEntry[]>(withQuery('/loyalty/me/entries', { offset: offset ? String(offset) : undefined })),
  });

export const useQuote = (bookingId: string) =>
  useQuery({ queryKey: ['quotes', bookingId], queryFn: () => apiGet<Quote>(`/bookings/${bookingId}/quote`) });

export function useSetTier(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tier: LoyaltyTier) => apiPatch(`/admin/users/${userId}/tier`, { tier }),
    // The admin may change their own card, so the current user and their prices are refreshed too.
    onSettled: () =>
      Promise.all(['admin', 'me', 'loyalty', 'quotes'].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  });
}
