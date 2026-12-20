import type { ReactNode } from 'react';

/** The empty state of a list: one plain sentence, optionally followed by what to do next. */
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
