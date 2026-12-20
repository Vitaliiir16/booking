import { useState, type FormEvent } from 'react';
import { useAdminCenters, useAdminCreate, useAdminHalls, useAdminUpdate } from '../../api/admin';
import type { Hall } from '../../api/catalog';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';
import { AddPanel, AdminRow } from '../../components/admin/AdminRow';
import { useHiddenBy } from '../../lib/hierarchy';
import { SPORTS, sportName, type Sport } from '../../lib/sports';
import { PageTitle } from '../../components/PageTitle';

export function AdminHallsPage() {
  const query = useAdminHalls();
  const hiddenBy = useHiddenBy();

  return (
    <section>
      <PageTitle title="Administration: Halls" />
      <h2>Halls</h2>
      <AddPanel title="Add hall">
        <HallForm />
      </AddPanel>
      <Loaded query={query}>
        {(halls) => (
          <ul className="rows">
            {halls.map((hall) => (
              <AdminRow
                key={hall.id}
                title={hall.name}
                meta={`${sportName(hall.sport)} · ${hall.centerName}`}
                active={hall.active}
                id={hall.id}
                endpoint="/admin/halls"
                note={hiddenBy.hall(hall)}
              >
                <HallForm hall={hall} />
              </AdminRow>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}

function HallForm({ hall }: { hall?: Hall }) {
  const centers = useAdminCenters();
  const create = useAdminCreate<Hall>('/admin/halls');
  const update = useAdminUpdate<Hall>('/admin/halls');
  const mutation = hall ? update : create;
  const [name, setName] = useState(hall?.name ?? '');
  const [centerId, setCenterId] = useState('');
  const [sport, setSport] = useState<Sport>('FOOTBALL');

  function submit(event: FormEvent) {
    event.preventDefault();
    if (hall) update.mutate({ id: hall.id, changes: { name } });
    else create.mutate({ centerId, name, sport }, { onSuccess: () => setName('') });
  }

  return (
    <form onSubmit={submit} className="form">
      {hall ? (
        <p className="hint">Centre and sport cannot be changed. Deactivate the hall and add a new one.</p>
      ) : (
        <>
          <label>
            Centre
            <select required value={centerId} onChange={(e) => setCenterId(e.target.value)}>
              <option value="">Choose a centre</option>
              {(centers.data ?? [])
                .filter((center) => center.active)
                .map((center) => (
                  <option key={center.id} value={center.id}>
                    {center.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Sport
            <select value={sport} onChange={(e) => setSport(e.target.value as Sport)}>
              {SPORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label>
        Name
        <input type="text" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <FormError error={mutation.error} />
      <button type="submit" disabled={mutation.isPending}>
        {hall ? 'Save changes' : 'Add hall'}
      </button>
    </form>
  );
}
