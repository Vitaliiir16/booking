import type { ReactNode } from 'react';
import { useAdminUpdate } from '../../api/admin';
import { FormError } from '../FormError';
import { Status } from '../Status';

/**
 * One manageable item: summary, activate/deactivate and an optional edit form.
 * The toggle has its own mutation, so a pending request or an error stays on this row.
 */
export function AdminRow({
  title,
  name = title,
  meta,
  active,
  id,
  endpoint,
  note,
  actions,
  children,
}: {
  title: string;
  /** What the buttons of this row are called to assistive technology when the title alone is not unique. */
  name?: string;
  meta: ReactNode;
  active: boolean;
  id: string;
  /** Admin collection path, for example /admin/halls. */
  endpoint: string;
  /** Why an active item is still hidden from customers, for example an inactive parent. */
  note?: string | null;
  /** Extra buttons next to Deactivate, for example Announce. */
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const toggle = useAdminUpdate<unknown>(endpoint);
  return (
    <li className="row row-block">
      <div className="row-main">
        <div>
          <span className="row-title">{title}</span>
          {!active && (
            <>
              {' '}
              <Status>Inactive</Status>
            </>
          )}
          <div className="muted">{meta}</div>
          {active && note && <p className="row-note">{note}</p>}
        </div>
        <div className="row-actions">
          {actions}
          <button
            type="button"
            className="secondary compact"
            aria-label={`${active ? 'Deactivate' : 'Activate'} ${name}`}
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
          <summary aria-label={`Edit ${name}`}>Edit</summary>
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
