import { useSearchParams } from 'react-router';

/** The API refuses an offset above 1 000 000, which is page 20 000 at 50 rows. */
const MAX_PAGE = 20_000;

/** A page index from the address; anything that is not a whole number from 1 up counts as the first page. */
function pageOf(text: string | null): number {
  const page = Number(text);
  return Number.isInteger(page) && page > 0 ? Math.min(page, MAX_PAGE) : 0;
}

/**
 * Filters and the page of an admin list, kept in the address so a reload or a link keeps them.
 * Changing a filter goes back to the first page.
 */
export function useUrlFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(keys.map((key) => [key, params.get(key) ?? ''])) as Record<K, string>;
  const page = pageOf(params.get('page'));

  function update(apply: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params);
    apply(next);
    setParams(next, { replace: true });
  }

  return {
    values,
    page,
    active: keys.some((key) => values[key] !== ''),
    set: (changes: Partial<Record<K, string>>) =>
      update((next) => {
        for (const [key, value] of Object.entries<string | undefined>(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        next.delete('page');
      }),
    setPage: (value: number) =>
      update((next) => (value > 0 ? next.set('page', String(value)) : next.delete('page'))),
    clear: () =>
      update((next) => {
        for (const key of keys) next.delete(key);
        next.delete('page');
      }),
  };
}
