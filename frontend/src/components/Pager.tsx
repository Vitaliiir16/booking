import { useEffect, useRef } from 'react';
import { LIST_PAGE_SIZE } from '../api/client';

/**
 * A page change is requested in a click handler, but the list is replaced while the next page
 * loads, so the Pager that was clicked may be gone when the rows arrive. The request therefore
 * lives here, and whichever Pager is shown next acts on it (only if it follows soon enough).
 */
let pageChangeRequestedAt = 0;
const REQUEST_VALID_MS = 10_000;

/**
 * Previous/next for paged lists. Hidden while everything fits one page. Without `total` a full
 * page means a next one may exist; with `total` the pager knows exactly. After a page change the
 * view returns to the top of the list and the focus goes to the list, so a keyboard or screen
 * reader user starts at the first row (the button they used may have just been disabled).
 */
export function Pager({
  page,
  count,
  total,
  onPage,
  pageSize = LIST_PAGE_SIZE,
}: {
  page: number;
  /** Number of rows on the current page. */
  count: number;
  /** Number of rows over all pages, when the API tells. */
  total?: number;
  onPage: (page: number) => void;
  pageSize?: number;
}) {
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    if (Date.now() - pageChangeRequestedAt > REQUEST_VALID_MS) return;
    pageChangeRequestedAt = 0;
    // The list this pager belongs to is the element right before it.
    const list = nav.current?.previousElementSibling;
    if (!(list instanceof HTMLElement)) return;
    if (!list.hasAttribute('tabindex')) list.setAttribute('tabindex', '-1');
    list.focus({ preventScroll: true });
    list.scrollIntoView({ block: 'start' });
  }, [page]);

  function go(target: number) {
    pageChangeRequestedAt = Date.now();
    onPage(target);
  }

  const hasNext = total === undefined ? count >= pageSize : (page + 1) * pageSize < total;
  if (page === 0 && !hasNext) return null;
  return (
    <nav ref={nav} className="pager" aria-label="Pages">
      <button type="button" className="secondary" disabled={page === 0} onClick={() => go(page - 1)}>
        Previous
      </button>
      <span className="muted" aria-live="polite">
        Page {page + 1}
        {total !== undefined && ` of ${Math.max(1, Math.ceil(total / pageSize))}`}
      </span>
      <button type="button" className="secondary" disabled={!hasNext} onClick={() => go(page + 1)}>
        Next
      </button>
    </nav>
  );
}
