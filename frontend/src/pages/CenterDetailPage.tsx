import { Link, useParams } from 'react-router';
import { useCenter } from '../api/catalog';
import { Empty } from '../components/Empty';
import { Loaded } from '../components/Loaded';
import { PageTitle } from '../components/PageTitle';
import { sportName } from '../lib/sports';

export function CenterDetailPage() {
  const { id = '' } = useParams();
  const query = useCenter(id);

  return (
    <Loaded query={query} page>
      {(center) => (
        <>
          <PageTitle title={center.name} />
          <h1>{center.name}</h1>
          <p className="muted">{center.address}</p>
          <h2>Halls</h2>
          {center.halls.length === 0 ? (
            <Empty>
              <p>No halls yet.</p>
            </Empty>
          ) : (
            <ul className="rows">
              {center.halls.map((hall) => (
                <li key={hall.id} className="row">
                  <div>
                    <Link to={`/halls/${hall.id}`}>
                      <strong>{hall.name}</strong>
                    </Link>
                  </div>
                  <div className="row-end muted">{sportName(hall.sport)}</div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Loaded>
  );
}
