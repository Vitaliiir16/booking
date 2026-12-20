import { useState } from 'react';
import { Link } from 'react-router';
import { useHalls } from '../api/catalog';
import { Empty } from '../components/Empty';
import { FilterSelect } from '../components/FilterSelect';
import { Loaded } from '../components/Loaded';
import { SPORTS, sportName } from '../lib/sports';
import { PageTitle } from '../components/PageTitle';

export function HallsPage() {
  const [sport, setSport] = useState('');
  const query = useHalls({ sport: sport || undefined });

  return (
    <section>
      <PageTitle title="Halls" />
      <h1>Halls</h1>
      <form className="filters" aria-label="Filter halls" onSubmit={(e) => e.preventDefault()}>
        <FilterSelect label="Sport" value={sport} options={SPORTS} onChange={setSport} />
      </form>
      <Loaded query={query}>
        {(halls) =>
          halls.length === 0 ? (
            <Empty>
              <p>No halls for this sport.</p>
            </Empty>
          ) : (
            <ul className="rows" aria-live="polite">
              {halls.map((hall) => (
                <li key={hall.id} className="row">
                  <div>
                    <Link to={`/halls/${hall.id}`}>
                      <strong>{hall.name}</strong>
                    </Link>
                    <div className="muted">{sportName(hall.sport)}</div>
                  </div>
                  <div className="row-end muted">{hall.centerName}</div>
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
    </section>
  );
}
