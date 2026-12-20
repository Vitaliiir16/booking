import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ErrorState } from './ErrorState';

/**
 * Renders the loading and error states of a query and the content once data is there.
 * `page` marks a page whose heading is part of the loaded content (see ErrorState).
 */
export function Loaded<T>({
  query,
  page = false,
  children,
}: {
  query: UseQueryResult<T>;
  page?: boolean;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <p role="status" className="muted page-state">Loading</p>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} page={page} />;
  return <>{children(query.data)}</>;
}
