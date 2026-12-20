import { ApiError } from '../api/client';
import { PageTitle } from './PageTitle';

/**
 * A page-level error. A failed request can be repeated; a missing page cannot, so it gets no button.
 * `page` is for a page whose own heading lives inside the data that failed to load: the error then
 * brings the heading and the tab title.
 */
export function ErrorState({ error, onRetry, page = false }: { error: Error; onRetry?: () => void; page?: boolean }) {
  const missing = error instanceof ApiError && error.status === 404;
  const retryable = !(error instanceof ApiError) || error.status === 0 || error.status >= 500;
  const heading = missing ? 'Not found' : 'Something went wrong';
  return (
    <>
      {page && (
        <>
          <PageTitle title={heading} />
          <h1>{heading}</h1>
        </>
      )}
      <div className="empty page-state" role="alert">
        <p className="error">{error.message}</p>
        {missing && <p>It may have been removed or deactivated.</p>}
        {retryable && onRetry && (
          <p>
            <button type="button" className="secondary compact" onClick={onRetry}>
              Try again
            </button>
          </p>
        )}
      </div>
    </>
  );
}
