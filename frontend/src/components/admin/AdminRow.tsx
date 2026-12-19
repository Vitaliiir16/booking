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
  actions,
  children,
}: {
  title: ReactNode;
  meta: ReactNode;
  active: boolean;
  id: string;
  /** Admin collection path, for example /admin/halls. */
  endpoint: string;
  /** Extra buttons next to Deactivate, for example Announce. */
  actions?: ReactNode;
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
        <div className="row-actions">
          {actions}
          <button
            type="button"
            className="secondary"
            disabled={toggle.isPending}
            onClick={() => toggle.mutate({ id, changes: { active: !active } })}
          >
            {active ? 'Deactivate' : 'Activate'}
          </button>
        </div>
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
