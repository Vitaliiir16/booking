import { Link, useParams } from 'react-router';
import { useSection } from '../api/catalog';
import { Loaded } from '../components/Loaded';
import { PageTitle } from '../components/PageTitle';
import { SlotList } from '../components/SlotList';
import { AGE_CATEGORIES, LEVELS, labelOf } from '../lib/format';
import { sportName } from '../lib/sports';

export function SectionDetailPage() {
  const { id = '' } = useParams();
  const query = useSection(id);

  return (
    <Loaded query={query} page>
      {(section) => (
        <>
          <PageTitle title={section.name} />
          <h1>{section.name}</h1>
          <p className="muted">
            {sportName(section.sport)} · {labelOf(LEVELS, section.level)} ·{' '}
            {labelOf(AGE_CATEGORIES, section.ageCategory)}
          </p>
          {section.description && <p>{section.description}</p>}
          <dl className="facts">
            <dt>Trainer</dt>
            <dd>
              <Link to={`/trainers/${section.trainerId}`}>{section.trainerName}</Link>
            </dd>
            <dt>Hall</dt>
            <dd>
              <Link to={`/halls/${section.hallId}`}>{section.hallName}</Link>
            </dd>
            <dt>Centre</dt>
            <dd>
              <Link to={`/centers/${section.centerId}`}>{section.centerName}</Link>
            </dd>
          </dl>
          <SlotList sectionId={section.id} />
        </>
      )}
    </Loaded>
  );
}
