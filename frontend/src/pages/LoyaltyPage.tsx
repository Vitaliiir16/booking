import { useState } from 'react';
import { Link } from 'react-router';
import {
  tierName,
  useLoyalty,
  useLoyaltyEntries,
  type LoyaltyEntry,
  type TierInfo,
} from '../api/loyalty';
import { LIST_PAGE_SIZE } from '../api/client';
import { Loaded } from '../components/Loaded';
import { PagedRows } from '../components/PagedRows';
import { Status } from '../components/Status';
import { formatDateTime, formatDay } from '../lib/format';
import { PageTitle } from '../components/PageTitle';

export function LoyaltyPage() {
  const summary = useLoyalty();

  return (
    <section>
      <PageTitle title="Loyalty" />
      <h1>Loyalty</h1>
      <p className="muted">
        Every confirmed booking earns bonus points, however it is paid. Points are only collected, and an administrator
        assigns the card.
      </p>
      <Loaded query={summary}>
        {(data) => (
          <>
            <dl className="facts">
              <dt>Your card</dt>
              <dd>
                <strong>{tierName(data.tier)}</strong>
              </dd>
              <dt>Bonus points</dt>
              <dd>
                <strong>{data.balance}</strong>
              </dd>
            </dl>
            <h2>Cards</h2>
            <ul className="rows">
              {data.tiers.map((info) => (
                <TierRow key={info.tier} info={info} current={info.tier === data.tier} />
              ))}
            </ul>
          </>
        )}
      </Loaded>
      <History />
    </section>
  );
}

function TierRow({ info, current }: { info: TierInfo; current: boolean }) {
  return (
    <li className="row">
      <div>
        <strong>{tierName(info.tier)}</strong>
        <div className="muted">{info.privilege}</div>
      </div>
      <div className="row-end">
        <div>+{info.bonusPoints} points per booking</div>
        {current && <Status tone="accent">Your card</Status>}
      </div>
    </li>
  );
}

function History() {
  const [page, setPage] = useState(0);
  const entries = useLoyaltyEntries(page * LIST_PAGE_SIZE);

  return (
    <>
      <h2>History</h2>
      <Loaded query={entries}>
        {(list) => (
          <PagedRows
            items={list}
            page={page}
            onPage={setPage}
            empty={<p>No points yet. Confirm a booking to earn them.</p>}
            row={(entry) => <EntryRow entry={entry} />}
          />
        )}
      </Loaded>
    </>
  );
}

function EntryRow({ entry }: { entry: LoyaltyEntry }) {
  return (
    <li className="row">
      <div>
        <Link to={`/bookings/${entry.bookingId}`} className="row-title">
          {entry.sectionName ?? 'Whole hall rental'}
        </Link>
        <div className="muted">
          {entry.hallName} · {formatDay(entry.slotStartsAt)}
        </div>
      </div>
      <div className="row-end">
        <strong>+{entry.points}</strong>
        <div className="muted">
          {tierName(entry.tier)} card · {formatDateTime(entry.createdAt)}
        </div>
      </div>
    </li>
  );
}
