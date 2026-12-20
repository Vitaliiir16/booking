import { Empty } from '../Empty';

/** The empty states of a filtered, paged admin list: no rows at all, no match, or a page past the end. */
export function ListEmpty({
  total,
  filtered,
  noun,
  onLastPage,
  onClear,
}: {
  /** Rows over all pages for the current filters. */
  total: number;
  filtered: boolean;
  /** Plural, for example "users". */
  noun: string;
  onLastPage: () => void;
  onClear: () => void;
}) {
  if (total > 0)
    return (
      <Empty>
        <p>This page is empty.</p>
        <p>
          <button type="button" className="link-button" onClick={onLastPage}>
            Go to the last page
          </button>
        </p>
      </Empty>
    );
  if (filtered)
    return (
      <Empty>
        <p>No {noun} match these filters.</p>
        <p>
          <button type="button" className="link-button" onClick={onClear}>
            Clear filters
          </button>
        </p>
      </Empty>
    );
  return (
    <Empty>
      <p>No {noun} yet.</p>
    </Empty>
  );
}
