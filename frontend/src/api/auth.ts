import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { Sport } from '../lib/sports';
import { ApiError, apiGet, apiPatch, apiPost, apiPutFile } from './client';
import type { LoyaltyTier } from './loyalty';
import { useSensitiveAction } from './sensitive-action';
import {
  ME_KEY,
  SESSION_ENDED_NOTICE,
  announceSessionChange,
  clearSignInNotice,
  purgeAccountData,
  rememberSignInNotice,
} from './session';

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

export function useCurrentUser() {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        const user = await apiGet<UserProfile>('/users/me');
        clearSignInNotice();
        return user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          // Nobody is signed in. If somebody was, the session ended behind this tab's back.
          if (queryClient.getQueryData(ME_KEY)) rememberSignInNotice(SESSION_ENDED_NOTICE);
          return null;
        }
        throw error;
      }
    },
    retry: false,
  });
}

// Cached data belongs to one account: drop everything except the current-user entry
// whenever the signed-in account changes, so one account never sees another's data.
function resetAccountData(queryClient: QueryClient, user: UserProfile | null) {
  purgeAccountData(queryClient);
  queryClient.setQueryData(ME_KEY, user);
  if (user) clearSignInNotice();
}

/** This tab now has `user` (or nobody); the other tabs are told to look again. */
function startSession(queryClient: QueryClient, user: UserProfile | null) {
  resetAccountData(queryClient, user);
  announceSessionChange();
}

export function useLogin() {
  const queryClient = useQueryClient();
  const send = useCallback(
    async (input: { email: string; password: string }) => {
      startSession(queryClient, await apiPost<UserProfile>('/auth/login', input));
    },
    [queryClient],
  );
  return useSensitiveAction(send);
}

interface RegisterResult {
  user: UserProfile;
  recoveryKey: string;
}

/** Resolves to the recovery key, which the caller shows once and keeps only in its own state. */
export function useRegister() {
  const queryClient = useQueryClient();
  const send = useCallback(
    async (input: { email: string; password: string; name: string }) => {
      const { user, recoveryKey } = await apiPost<RegisterResult>('/auth/register', input);
      startSession(queryClient, user);
      return recoveryKey;
    },
    [queryClient],
  );
  return useSensitiveAction(send);
}

/** Signing out counts only when the server has ended the session: a 401 means it already had. */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    // Sign-out must really be tried (and fail visibly) while the browser reports it is offline:
    // a paused mutation would do nothing now and sign the user out by itself later.
    networkMode: 'always',
    mutationFn: async () => {
      try {
        await apiPost<void>('/auth/logout');
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
      }
    },
    onSuccess: () => startSession(queryClient, null),
  });
}

/** Sets a new password with the recovery key. Resolves to the new key; nobody is signed in afterwards. */
export function useResetPassword() {
  const queryClient = useQueryClient();
  const send = useCallback(
    async (input: { email: string; recoveryKey: string; newPassword: string }) => {
      const { recoveryKey } = await apiPost<{ recoveryKey: string }>('/auth/reset-password', input);
      // Every session of the account ended; this tab may have been one of them.
      announceSessionChange();
      void queryClient.invalidateQueries({ queryKey: ME_KEY });
      return recoveryKey;
    },
    [queryClient],
  );
  return useSensitiveAction(send);
}

/** The server ends every session, this one included. */
export function useChangePassword() {
  const queryClient = useQueryClient();
  const send = useCallback(
    async ({ keyExists, ...input }: { currentPassword: string; newPassword: string; keyExists: boolean }) => {
      await apiPost<void>('/users/me/password', input);
      rememberSignInNotice(
        keyExists ? 'Your password was changed. Sign in again. Your recovery key is still valid.' : 'Your password was changed. Sign in again.',
      );
      startSession(queryClient, null);
    },
    [queryClient],
  );
  return useSensitiveAction(send);
}

export interface RecoveryKeyStatus {
  exists: boolean;
  createdAt: string | null;
}

const RECOVERY_KEY_STATUS = ['recovery-key'] as const;

export const useRecoveryKeyStatus = () =>
  useQuery({
    queryKey: RECOVERY_KEY_STATUS,
    queryFn: () => apiGet<RecoveryKeyStatus>('/users/me/recovery-key'),
  });

/** Creates the first recovery key or replaces the current one. Resolves to the new key. */
export function useGenerateRecoveryKey() {
  const queryClient = useQueryClient();
  const send = useCallback(
    async (input: { currentPassword: string }) => {
      try {
        const { recoveryKey } = await apiPost<{ recoveryKey: string; createdAt: string }>('/users/me/recovery-key', input);
        return recoveryKey;
      } finally {
        // Also after a failure: a lost answer may still have changed the key, the status shows it.
        void queryClient.invalidateQueries({ queryKey: RECOVERY_KEY_STATUS });
      }
    },
    [queryClient],
  );
  return useSensitiveAction(send);
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: ProfileChanges) => apiPatch<UserProfile>('/users/me', changes),
    onSuccess: (user) => {
      // The answer belongs to the account that sent the change; another tab may have switched since.
      if (queryClient.getQueryData<UserProfile | null>(ME_KEY)?.id !== user.id) return;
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
