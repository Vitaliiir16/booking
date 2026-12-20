import { useAdminPublish } from '../../api/admin';
import { FormError } from '../FormError';

/** Announces one item once. The result and any error stay on the row that owns the button. */
export function PublishButton({ endpoint, id, label = 'Announce' }: { endpoint: string; id: string; label?: string }) {
  const publish = useAdminPublish(endpoint);
  return (
    <>
      <button type="button" className="compact outline" disabled={publish.isPending} onClick={() => publish.mutate(id)}>
        {publish.isPending ? 'Announcing...' : label}
      </button>
      <FormError error={publish.error} />
    </>
  );
}
