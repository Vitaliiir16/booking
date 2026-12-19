import type { ReactNode } from 'react';
import { useAdminUpdate } from '../../api/admin';
import { FormError } from '../FormError';

/**
 * One manageable item: summary, activate/deactivate and an optional edit form.
 * The toggle has its own mutation, so a pending request or an error stays on this row.
 */
export function AdminRow({
  title,
  meta,
  active,
  id,
  endpoint,
  children,
}: {
  title: ReactNode;
  meta: ReactNode;
  active: boolean;
  id: string;
  /** Admin collection path, for example /admin/halls. */
  endpoint: string;
  children?: ReactNode;
}) {
  const toggle = useAdminUpdate<unknown>(endpoint);
  return (
    <li className="row row-block">
      <div className="row-main">
        <div>
          <strong>{title}</strong>
          {!active && <span className="status-off"> · Inactive</span>}
          <div className="muted">{meta}</div>
        </div>
        <button
          type="button"
          className="secondary"
          disabled={toggle.isPending}
          onClick={() => toggle.mutate({ id, changes: { active: !active } })}
        >
          {active ? 'Deactivate' : 'Activate'}
        </button>
      </div>
      <FormError error={toggle.error} />
      {children && (
        <details className="edit">
          <summary>Edit</summary>
          {children}
        </details>
      )}
    </li>
  );
}

export function AddPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="panel">
      <summary>{title}</summary>
      {children}
    </details>
  );
}
