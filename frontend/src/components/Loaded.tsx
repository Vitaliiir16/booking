import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { FormError } from './FormError';

/** Renders the loading and error states of a query and the content once data is there. */
export function Loaded<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <p role="status">Loading...</p>;
  if (query.isError) return <FormError error={query.error} />;
  return <>{children(query.data)}</>;
}
