import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { Sport } from '../lib/sports';
import { ApiError, apiGet, apiPatch, apiPost, apiPutFile } from './client';
import type { LoyaltyTier } from './loyalty';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: 'CUSTOMER' | 'ADMIN';
  loyaltyTier: LoyaltyTier;
  preferredSports: Sport[];
  hasAvatar: boolean;
  createdAt: string;
}

export interface ProfileChanges {
  name?: string;
  email?: string;
  phone?: string | null;
  preferredSports?: Sport[];
}

const ME_KEY = ['me'] as const;

export function useCurrentUser() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return await apiGet<UserProfile>('/users/me');
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
  });
}

// Cached data belongs to one account: drop everything except the current-user entry
// whenever the signed-in account changes, so one account never sees another's data.
function resetAccountData(queryClient: QueryClient, user: UserProfile | null) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_KEY[0] });
  queryClient.setQueryData(ME_KEY, user);
}

function useSessionMutation<TInput>(path: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) => apiPost<UserProfile>(path, input),
    onSuccess: (user) => resetAccountData(queryClient, user),
  });
}

export const useLogin = () =>
  useSessionMutation<{ email: string; password: string }>('/auth/login');

export const useRegister = () =>
  useSessionMutation<{ email: string; password: string; name: string }>('/auth/register');

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<void>('/auth/logout'),
    onSettled: () => resetAccountData(queryClient, null),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: ProfileChanges) => apiPatch<UserProfile>('/users/me', changes),
    onSuccess: (user) => {
      queryClient.setQueryData(ME_KEY, user);
      // Offers are chosen by the preferred sports, so they may be different now.
      return queryClient.invalidateQueries({ queryKey: ['offers'] });
    },
  });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => apiPutFile('/users/me/avatar', file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),
  });
}
