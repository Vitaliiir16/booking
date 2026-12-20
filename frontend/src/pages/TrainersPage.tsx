import { Link } from 'react-router';
import { useTrainers } from '../api/catalog';
import { Empty } from '../components/Empty';
import { Loaded } from '../components/Loaded';
import { sportName } from '../lib/sports';
import { PageTitle } from '../components/PageTitle';

export function TrainersPage() {
  const query = useTrainers();

  return (
    <section>
      <PageTitle title="Trainers" />
      <h1>Trainers</h1>
      <Loaded query={query}>
        {(trainers) =>
          trainers.length === 0 ? (
            <Empty>
              <p>No trainers yet.</p>
            </Empty>
          ) : (
            <ul className="rows">
              {trainers.map((trainer) => (
                <li key={trainer.id} className="row">
                  <div>
                    <Link to={`/trainers/${trainer.id}`}>
                      <strong>{trainer.name}</strong>
                    </Link>
                    <div className="muted">{trainer.sports.map(sportName).join(', ')}</div>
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
