import type { ReactNode } from 'react';

type Tone = 'ok' | 'warn' | 'accent' | 'off';

/** A state word with a small dot: the colour repeats what the word says, it never replaces it. */
export function Status({ tone = 'off', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`status status-${tone}`}>{children}</span>;
}
