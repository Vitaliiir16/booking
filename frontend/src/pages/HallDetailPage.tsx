import { Link, useParams } from 'react-router';
import { useHall } from '../api/catalog';
import { Loaded } from '../components/Loaded';
import { PageTitle } from '../components/PageTitle';
import { SlotList } from '../components/SlotList';
import { sportName } from '../lib/sports';

export function HallDetailPage() {
  const { id = '' } = useParams();
  const query = useHall(id);

  return (
    <Loaded query={query} page>
      {(hall) => (
        <>
          <PageTitle title={hall.name} />
          <h1>{hall.name}</h1>
          <p className="muted">{sportName(hall.sport)}</p>
          <dl className="facts">
            <dt>Centre</dt>
            <dd>
              <Link to={`/centers/${hall.centerId}`}>{hall.centerName}</Link>
            </dd>
            <dt>Address</dt>
            <dd>{hall.centerAddress}</dd>
          </dl>
          <SlotList hallId={hall.id} />
        </>
      )}
    </Loaded>
  );
}
