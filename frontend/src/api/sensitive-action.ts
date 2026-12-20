import { useCallback, useRef, useState } from 'react';

/**
 * Sends a request that carries a password or a recovery key. Unlike a mutation of the query
 * library it keeps nothing but the pending flag and the error: the secret input and the secret
 * answer are never stored in a cache, and nothing is retried. A second call while one is running
 * is ignored, so a double click sends one request. `send` must be stable (useCallback).
 */
export function useSensitiveAction<TInput, TResult>(send: (input: TInput) => Promise<TResult>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const busy = useRef(false);

  const run = useCallback(
    async (input: TInput): Promise<TResult | undefined> => {
      if (busy.current) return undefined;
      busy.current = true;
      setPending(true);
      setError(null);
      try {
        return await send(input);
      } catch (caught) {
        setError(caught instanceof Error ? caught : new Error(String(caught)));
        return undefined;
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [send],
  );

  const clearError = useCallback(() => setError(null), []);
  return { run, pending, error, clearError };
}
