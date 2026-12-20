import { Link } from 'react-router';
import { useCenters } from '../api/catalog';
import { Empty } from '../components/Empty';
import { Loaded } from '../components/Loaded';
import { PageTitle } from '../components/PageTitle';

export function CentersPage() {
  const query = useCenters();

  return (
    <section>
      <PageTitle title="Centres" />
      <h1>Centres</h1>
      <Loaded query={query}>
        {(centers) =>
          centers.length === 0 ? (
            <Empty>
              <p>No centres yet.</p>
            </Empty>
          ) : (
            <ul className="rows">
              {centers.map((center) => (
                <li key={center.id} className="row">
                  <div>
                    <Link to={`/centers/${center.id}`}>
                      <strong>{center.name}</strong>
                    </Link>
                    <div className="muted">{center.address}</div>
                  </div>
                  <div className="row-end muted">
                    {center.halls.length} {center.halls.length === 1 ? 'hall' : 'halls'}
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
    </section>
  );
}
