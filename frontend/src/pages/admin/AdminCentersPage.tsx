import { useState, type FormEvent } from 'react';
import { useAdminCreate, useAdminUpdate, useAdminCenters } from '../../api/admin';
import type { Center } from '../../api/catalog';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';
import { AddPanel, AdminRow } from '../../components/admin/AdminRow';
import { PageTitle } from '../../components/PageTitle';

export function AdminCentersPage() {
  const query = useAdminCenters();

  return (
    <section>
      <PageTitle title="Administration: Centres" />
      <h2>Centres</h2>
      <AddPanel title="Add centre">
        <CenterForm />
      </AddPanel>
      <Loaded query={query}>
        {(centers) => (
          <ul className="rows">
            {centers.map((center) => (
              <AdminRow
                key={center.id}
                title={center.name}
                meta={`${center.address} · ${center.halls.length} halls`}
                active={center.active}
                id={center.id}
                endpoint="/admin/centers"
              >
                <CenterForm center={center} />
              </AdminRow>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}

function CenterForm({ center }: { center?: Center }) {
  const create = useAdminCreate<Center>('/admin/centers');
  const update = useAdminUpdate<Center>('/admin/centers');
  const mutation = center ? update : create;
  const [name, setName] = useState(center?.name ?? '');
  const [address, setAddress] = useState(center?.address ?? '');

  function submit(event: FormEvent) {
    event.preventDefault();
    const body = { name, address };
    if (center) update.mutate({ id: center.id, changes: body });
    else
      create.mutate(body, {
        onSuccess: () => {
          setName('');
          setAddress('');
        },
      });
  }

  return (
    <form onSubmit={submit} className="form">
      <label>
        Name
        <input type="text" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Address
        <input type="text" required maxLength={200} value={address} onChange={(e) => setAddress(e.target.value)} />
      </label>
      <FormError error={mutation.error} />
      <button type="submit" disabled={mutation.isPending}>
        {center ? 'Save changes' : 'Add centre'}
      </button>
    </form>
  );
}
