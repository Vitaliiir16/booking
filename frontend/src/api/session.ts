import type { QueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from './client';

/** The query that answers "who is signed in in this tab". Everything else cached belongs to that account. */
export const ME_KEY = ['me'] as const;

const isAccountData = (query: { queryKey: readonly unknown[] }) => query.queryKey[0] !== ME_KEY[0];

/**
 * Forgets everything cached for the previous account and cancels the requests still running for
 * it, so a late answer cannot fill the cache again.
 */
export function purgeAccountData(queryClient: QueryClient) {
  void queryClient.cancelQueries({ predicate: isAccountData });
  queryClient.removeQueries({ predicate: isAccountData });
}

// ---- why the user is asked to sign in again ---------------------------------------------------

// Set when this tab's session ended (the server refused it, or the password was changed here); read
// by the redirect to Sign in, which then explains why. It expires, so it never explains a sign-in
// page that is opened much later.
const NOTICE_LIFETIME_MS = 15_000;
export const SESSION_ENDED_NOTICE = 'Your session has ended. Sign in again.';
let notice: { text: string; at: number } | null = null;

export const rememberSignInNotice = (text: string) => {
  notice = { text, at: Date.now() };
};
export const clearSignInNotice = () => {
  notice = null;
};
export const currentSignInNotice = () =>
  notice && Date.now() - notice.at < NOTICE_LIFETIME_MS ? notice.text : undefined;

// ---- other tabs -------------------------------------------------------------------------------

// The message only says "the session changed" (login, sign-out, password change or reset). It carries
// no account data, password, key or token: each tab asks the server who is signed in.
const CHANNEL_NAME = 'booking-session';
let channel: BroadcastChannel | null = null;

export function announceSessionChange() {
  channel?.postMessage({ type: 'session-changed' });
}

/**
 * Wires one tab to the session: purges the cache when the signed-in account changes, reacts to
 * the other tabs, to a 401 and to a page restored from the back-forward cache. Called once.
 */
export function watchSession(queryClient: QueryClient) {
  // The cache of one account must never be shown to another: whenever the answer of `me` names a
  // different account than before (another tab signed in, the session ended), purge it.
  let knownId: string | null | undefined;
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success') return;
    if (event.query.queryKey[0] !== ME_KEY[0]) return;
    const id = (event.query.state.data as { id: string } | null)?.id ?? null;
    if (knownId !== undefined && knownId !== id) purgeAccountData(queryClient);
    knownId = id;
  });

  setUnauthorizedHandler(() => {
    if (!queryClient.getQueryData(ME_KEY)) return;
    rememberSignInNotice(SESSION_ENDED_NOTICE);
    // Ask the server instead of assuming: a late 401 of an earlier request must not sign out a
    // session that was started since.
    void queryClient.invalidateQueries({ queryKey: ME_KEY });
  });

  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<unknown>) => {
      if ((event.data as { type?: unknown } | null)?.type !== 'session-changed') return;
      purgeAccountData(queryClient);
      void queryClient.invalidateQueries({ queryKey: ME_KEY });
    };
  }

  // A page restored by the browser's back button keeps its old memory: check the session again.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) void queryClient.invalidateQueries();
  });
}
