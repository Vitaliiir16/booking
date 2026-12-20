import { Fragment, type ReactNode } from 'react';
import { LIST_PAGE_SIZE } from '../api/client';
import { Empty } from './Empty';
import { Pager } from './Pager';

/**
 * The rows of an offset-paged list with its empty state and pager. `empty` is shown on the first
 * page; a later page that comes back empty says so instead of "nothing yet".
 */
export function PagedRows<T extends { id: string }>({
  items,
  page,
  onPage,
  pageSize = LIST_PAGE_SIZE,
  total,
  empty,
  row,
}: {
  items: T[];
  page: number;
  onPage: (page: number) => void;
  pageSize?: number;
  total?: number;
  empty: ReactNode;
  row: (item: T) => ReactNode;
}) {
  if (items.length === 0) {
    return (
      <>
        <Empty>{page ? <p>This page is empty.</p> : empty}</Empty>
        <Pager page={page} count={0} pageSize={pageSize} onPage={onPage} />
      </>
    );
  }
  return (
    <>
      <ul className="rows">
        {items.map((item) => (
          <Fragment key={item.id}>{row(item)}</Fragment>
        ))}
      </ul>
      <Pager page={page} count={items.length} total={total} pageSize={pageSize} onPage={onPage} />
    </>
  );
}
