import { useParams } from 'react-router';
import { useTrainer } from '../api/catalog';
import { Loaded } from '../components/Loaded';
import { PageTitle } from '../components/PageTitle';
import { SectionRow } from '../components/SectionRow';
import { sportName } from '../lib/sports';

export function TrainerDetailPage() {
  const { id = '' } = useParams();
  const query = useTrainer(id);

  return (
    <Loaded query={query} page>
      {(trainer) => (
        <>
          <PageTitle title={trainer.name} />
          <h1>{trainer.name}</h1>
          <p className="muted">{trainer.sports.map(sportName).join(', ')}</p>
          {trainer.bio && <p>{trainer.bio}</p>}
          <h2>Sections</h2>
          {trainer.sections.length === 0 ? (
            <p className="muted">This trainer has no active sections.</p>
          ) : (
            <ul className="rows">
              {trainer.sections.map((section) => (
                <SectionRow key={section.id} section={section} />
              ))}
            </ul>
          )}
        </>
      )}
    </Loaded>
  );
}
