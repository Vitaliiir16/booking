import { useState, type FormEvent } from 'react';
import { useAdminCreate, useAdminHalls, useAdminSections, useAdminTrainers, useAdminUpdate } from '../../api/admin';
import type { Section } from '../../api/catalog';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';
import { AddPanel, AdminRow } from '../../components/admin/AdminRow';
import { PublishButton } from '../../components/admin/PublishButton';
import { AGE_CATEGORIES, LEVELS, formatDateTime, labelOf, type AgeCategory, type Level } from '../../lib/format';
import { useHiddenBy } from '../../lib/hierarchy';
import { sportName } from '../../lib/sports';
import { PageTitle } from '../../components/PageTitle';

export function AdminSectionsPage() {
  const query = useAdminSections();
  const hiddenBy = useHiddenBy();

  return (
    <section>
      <PageTitle title="Administration: Sections" />
      <h2>Sections</h2>
      <p className="hint">
        Announcing is a one-time notice: customers who prefer the sport get a notification and see the section under Offers.
        It does not change who can see the section in the catalogue; only Active does.
      </p>
      <AddPanel title="Add section">
        <SectionForm />
      </AddPanel>
      <Loaded query={query}>
        {(sections) => (
          <ul className="rows">
            {sections.map((section) => (
              <AdminRow
                key={section.id}
                title={section.name}
                meta={`${sportName(section.sport)} · ${labelOf(LEVELS, section.level)} · ${labelOf(AGE_CATEGORIES, section.ageCategory)} · ${section.hallName}, ${section.centerName} · ${section.trainerName} · ${section.publishedAt ? `Announced ${formatDateTime(section.publishedAt)}` : 'Not announced'}`}
                active={section.active}
                id={section.id}
                endpoint="/admin/sections"
                note={hiddenBy.section(section)}
                actions={
                  !section.publishedAt && section.active ? (
                    <PublishButton endpoint="/admin/sections" id={section.id} />
                  ) : null
                }
              >
                <SectionForm section={section} />
              </AdminRow>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}

function SectionForm({ section }: { section?: Section }) {
  const halls = useAdminHalls();
  const trainers = useAdminTrainers();
  const create = useAdminCreate<Section>('/admin/sections');
  const update = useAdminUpdate<Section>('/admin/sections');
  const mutation = section ? update : create;
  const [name, setName] = useState(section?.name ?? '');
  const [description, setDescription] = useState(section?.description ?? '');
  const [level, setLevel] = useState<Level>(section?.level ?? 'BEGINNER');
  const [ageCategory, setAgeCategory] = useState<AgeCategory>(section?.ageCategory ?? 'ADULTS');
  const [hallId, setHallId] = useState('');
  const [trainerId, setTrainerId] = useState('');

  // A section takes the sport of its hall, and only trainers who coach it can lead it.
  const hall = (halls.data ?? []).find((h) => h.id === hallId);
  const eligibleTrainers = (trainers.data ?? []).filter(
    (t) => t.active && hall && t.sports.includes(hall.sport),
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    const shared = { name, description, level, ageCategory };
    if (section) update.mutate({ id: section.id, changes: shared });
    else if (hall)
      create.mutate(
        { ...shared, hallId, trainerId, sport: hall.sport },
        { onSuccess: () => { setName(''); setDescription(''); } },
      );
  }

  return (
    <form onSubmit={submit} className="form">
      {section ? (
        <p className="hint">Hall, trainer and sport cannot be changed. Deactivate the section and add a new one.</p>
      ) : (
        <>
          <label>
            Hall
            <select
              required
              value={hallId}
              onChange={(e) => {
                setHallId(e.target.value);
                setTrainerId('');
              }}
            >
              <option value="">Choose a hall</option>
              {(halls.data ?? [])
                .filter((h) => h.active)
                .map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({sportName(h.sport)}, {h.centerName})
                  </option>
                ))}
            </select>
          </label>
          <label>
            Trainer
            <select required value={trainerId} onChange={(e) => setTrainerId(e.target.value)} disabled={!hall}>
              <option value="">{hall ? 'Choose a trainer' : 'Choose a hall first'}</option>
              {eligibleTrainers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            {hall && eligibleTrainers.length === 0 && (
              <span className="hint">No active trainer coaches {sportName(hall.sport)}.</span>
            )}
          </label>
        </>
      )}
      <label>
        Name
        <input type="text" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Description
        <textarea rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label>
        Level
        <select value={level} onChange={(e) => setLevel(e.target.value as Level)}>
          {LEVELS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Age category
        <select value={ageCategory} onChange={(e) => setAgeCategory(e.target.value as AgeCategory)}>
          {AGE_CATEGORIES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <FormError error={mutation.error} />
      <button type="submit" disabled={mutation.isPending}>
        {section ? 'Save changes' : 'Add section'}
      </button>
    </form>
  );
}
