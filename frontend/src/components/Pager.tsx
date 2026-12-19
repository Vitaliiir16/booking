import { SLOT_PAGE_SIZE } from '../api/catalog';

/** Previous/next for lists the API returns in full pages. Hidden while everything fits one page. */
export function Pager({
  page,
  count,
  onPage,
  pageSize = SLOT_PAGE_SIZE,
}: {
  page: number;
  /** Number of rows on the current page; a full page means a next one may exist. */
  count: number;
  onPage: (page: number) => void;
  pageSize?: number;
}) {
  const hasNext = count >= pageSize;
  if (page === 0 && !hasNext) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="secondary" disabled={page === 0} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <span className="muted">Page {page + 1}</span>
      <button type="button" className="secondary" disabled={!hasNext} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </nav>
  );
}
