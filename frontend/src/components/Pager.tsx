import { SLOT_PAGE_SIZE } from '../api/catalog';

/**
 * Previous/next for paged lists. Hidden while everything fits one page. Without `total` a full
 * page means a next one may exist; with `total` the pager knows exactly.
 */
export function Pager({
  page,
  count,
  total,
  onPage,
  pageSize = SLOT_PAGE_SIZE,
}: {
  page: number;
  /** Number of rows on the current page. */
  count: number;
  /** Number of rows over all pages, when the API tells. */
  total?: number;
  onPage: (page: number) => void;
  pageSize?: number;
}) {
  const hasNext = total === undefined ? count >= pageSize : (page + 1) * pageSize < total;
  if (page === 0 && !hasNext) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="secondary" disabled={page === 0} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <span className="muted">
        Page {page + 1}
        {total !== undefined && ` of ${Math.max(1, Math.ceil(total / pageSize))}`}
      </span>
      <button type="button" className="secondary" disabled={!hasNext} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </nav>
  );
}
