import { Link } from 'react-router';
import { useOffers, type OfferPromotion, type OfferSection } from '../api/offers';
import { Empty } from '../components/Empty';
import { Loaded } from '../components/Loaded';
import { formatDateTime, formatDay } from '../lib/format';
import { sportName } from '../lib/sports';
import { PageTitle } from '../components/PageTitle';

export function OffersPage() {
  const offers = useOffers();

  return (
    <section>
      <PageTitle title="Offers" />
      <h1>Offers</h1>
      <Loaded query={offers}>
        {(data) => (
          <>
            <p className="muted">
              {data.preferredSports.length > 0
                ? `Chosen for your preferred sports: ${data.preferredSports.map(sportName).join(', ')}. `
                : 'You have not chosen preferred sports, so only offers for everyone are shown. '}
              <Link to="/profile">Change your sports in the profile</Link>
            </p>
            <h2>Promotions</h2>
            <p className="hint">Promotions are information only. They do not change the price of a booking.</p>
            {data.promotions.length === 0 ? (
              <Empty>
                <p>No running promotions for you right now.</p>
              </Empty>
            ) : (
              <ul className="rows">
                {data.promotions.map((promotion) => (
                  <PromotionRow key={promotion.id} promotion={promotion} />
                ))}
              </ul>
            )}
            <h2>New sections</h2>
            {data.sections.length === 0 ? (
              <Empty>
                <p>
                  {data.preferredSports.length > 0
                    ? 'No new sections in your sports in the last 30 days.'
                    : 'Choose preferred sports to see new sections.'}
                </p>
              </Empty>
            ) : (
              <ul className="rows">
                {data.sections.map((section) => (
                  <SectionRow key={section.id} section={section} />
                ))}
              </ul>
            )}
          </>
        )}
      </Loaded>
    </section>
  );
}

function PromotionRow({ promotion }: { promotion: OfferPromotion }) {
  return (
    <li className="row">
      <div>
        <strong>{promotion.title}</strong>
        {promotion.description && <div className="muted">{promotion.description}</div>}
      </div>
      <div className="row-end">
        <div>{promotion.sport ? sportName(promotion.sport) : 'For everyone'}</div>
        <div className="muted">Until {formatDateTime(promotion.endsAt)}</div>
      </div>
    </li>
  );
}

function SectionRow({ section }: { section: OfferSection }) {
  return (
    <li className="row">
      <div>
        <Link to={`/sections/${section.id}`} className="row-title">
          {section.name}
        </Link>
        <div className="muted">
          {section.hallName}, {section.centerName} · {section.trainerName}
        </div>
      </div>
      <div className="row-end">
        <div>{sportName(section.sport)}</div>
        <div className="muted">Announced {formatDay(section.announcedAt)}</div>
      </div>
    </li>
  );
}
