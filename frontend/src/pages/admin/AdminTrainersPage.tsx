import { useState, type FormEvent } from 'react';
import { useAdminCreate, useAdminTrainers, useAdminUpdate } from '../../api/admin';
import type { Trainer } from '../../api/catalog';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';
import { AddPanel, AdminRow } from '../../components/admin/AdminRow';
import { SPORTS, sportName, type Sport } from '../../lib/sports';
import { PageTitle } from '../../components/PageTitle';

export function AdminTrainersPage() {
  const query = useAdminTrainers();

  return (
    <section>
      <PageTitle title="Administration: Trainers" />
      <h2>Trainers</h2>
      <AddPanel title="Add trainer">
        <TrainerForm />
      </AddPanel>
      <Loaded query={query}>
        {(trainers) => (
          <ul className="rows">
            {trainers.map((trainer) => (
              <AdminRow
                key={trainer.id}
                title={trainer.name}
                meta={trainer.sports.map(sportName).join(', ')}
                active={trainer.active}
                id={trainer.id}
                endpoint="/admin/trainers"
              >
                <TrainerForm trainer={trainer} />
              </AdminRow>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}

function TrainerForm({ trainer }: { trainer?: Trainer }) {
  const create = useAdminCreate<Trainer>('/admin/trainers');
  const update = useAdminUpdate<Trainer>('/admin/trainers');
  const mutation = trainer ? update : create;
  const [name, setName] = useState(trainer?.name ?? '');
  const [bio, setBio] = useState(trainer?.bio ?? '');
  const [sports, setSports] = useState<Sport[]>(trainer?.sports ?? []);

  function toggleSport(sport: Sport) {
    setSports((current) =>
      current.includes(sport) ? current.filter((s) => s !== sport) : [...current, sport],
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (trainer) update.mutate({ id: trainer.id, changes: { name, bio } });
    else
      create.mutate({ name, bio, sports }, {
        onSuccess: () => {
          setName('');
          setBio('');
          setSports([]);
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
        Bio
        <textarea rows={3} maxLength={2000} value={bio} onChange={(e) => setBio(e.target.value)} />
      </label>
      {trainer ? (
        <p className="hint">
          Sports cannot be changed ({trainer.sports.map(sportName).join(', ')}). Deactivate the
          trainer and add a new one.
        </p>
      ) : (
        <fieldset>
          <legend>Sports coached</legend>
          <div className="checkbox-grid">
            {SPORTS.map((sport) => (
              <label key={sport.value} className="checkbox">
                <input
                  type="checkbox"
                  checked={sports.includes(sport.value)}
                  onChange={() => toggleSport(sport.value)}
                />
                {sport.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <FormError error={mutation.error} />
      <button type="submit" disabled={mutation.isPending || (!trainer && sports.length === 0)}>
        {trainer ? 'Save changes' : 'Add trainer'}
      </button>
    </form>
  );
}
