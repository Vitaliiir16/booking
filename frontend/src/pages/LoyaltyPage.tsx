import { useState } from 'react';
import { Link } from 'react-router';
import {
  LOYALTY_PAGE_SIZE,
  tierName,
  useLoyalty,
  useLoyaltyEntries,
  type LoyaltyEntry,
  type TierInfo,
} from '../api/loyalty';
import { Loaded } from '../components/Loaded';
import { Pager } from '../components/Pager';
import { formatDateTime, formatDay } from '../lib/format';

export function LoyaltyPage() {
  const summary = useLoyalty();

  return (
    <section>
      <h1>Loyalty</h1>
      <p className="muted">
        You earn bonus points for every confirmed booking, however it is paid: with a payment, with a pass or free.
        Points are collected only. A card is assigned by an administrator.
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
        {current && <div className="muted">Your card</div>}
      </div>
    </li>
  );
}

function History() {
  const [page, setPage] = useState(0);
  const entries = useLoyaltyEntries(page * LOYALTY_PAGE_SIZE);

  return (
    <>
      <h2>History</h2>
      <Loaded query={entries}>
        {(list) =>
          list.length === 0 ? (
            <>
              <p className="muted">{page ? 'No more awards.' : 'No points yet. Confirm a booking to earn them.'}</p>
              <Pager page={page} count={0} pageSize={LOYALTY_PAGE_SIZE} onPage={setPage} />
            </>
          ) : (
            <>
              <ul className="rows">
                {list.map((entry) => (
                  <EntryRow key={entry.id} entry={entry} />
                ))}
              </ul>
              <Pager page={page} count={list.length} pageSize={LOYALTY_PAGE_SIZE} onPage={setPage} />
            </>
          )
        }
      </Loaded>
    </>
  );
}

function EntryRow({ entry }: { entry: LoyaltyEntry }) {
  return (
    <li className="row">
      <div>
        <Link to={`/bookings/${entry.bookingId}`}>
          <strong>{entry.sectionName ?? 'Whole hall rental'}</strong>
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
