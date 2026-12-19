import { useState } from 'react';
import { SLOT_PAGE_SIZE, useSlots, type Slot } from '../api/catalog';
import { formatDay, formatPrice, formatTimeRange } from '../lib/format';
import { BookSlotButton } from './BookSlotButton';
import { Loaded } from './Loaded';
import { Pager } from './Pager';

/** Upcoming slots of one hall or section, optionally narrowed to a day. */
export function SlotList({ hallId, sectionId }: { hallId?: string; sectionId?: string }) {
  const [date, setDate] = useState('');
  const [page, setPage] = useState(0);
  const query = useSlots({
    hallId,
    sectionId,
    date: date || undefined,
    offset: page ? String(page * SLOT_PAGE_SIZE) : undefined,
  });

  function changeDate(value: string) {
    setDate(value);
    setPage(0);
  }

  return (
    <section aria-labelledby="slots-heading">
      <h2 id="slots-heading">Upcoming slots</h2>
      <label className="inline-field">
        Day
        <input type="date" value={date} onChange={(event) => changeDate(event.target.value)} />
      </label>
      {date && (
        <button type="button" className="link-button" onClick={() => changeDate('')}>
          Show all days
        </button>
      )}
      <Loaded query={query}>
        {(slots) =>
          slots.length === 0 ? (
            <>
              <p className="muted">
                {page ? 'No more slots.' : `No upcoming slots${date ? ' on this day' : ''}.`}
              </p>
              <Pager page={page} count={0} onPage={setPage} />
            </>
          ) : (
            <>
              <ul className="rows">
                {slots.map((slot) => (
                  <SlotRow key={slot.id} slot={slot} showSection={!sectionId} />
                ))}
              </ul>
              <Pager page={page} count={slots.length} onPage={setPage} />
            </>
          )
        }
      </Loaded>
    </section>
  );
}

function SlotRow({ slot, showSection }: { slot: Slot; showSection: boolean }) {
  const what = slot.sectionName ?? 'Whole hall rental';
  return (
    <li className="row">
      <div>
        <strong>
          {formatDay(slot.startsAt)}, {formatTimeRange(slot.startsAt, slot.endsAt)}
        </strong>
        <div className="muted">
          {showSection ? `${what} · ` : ''}
          {slot.hallName}
          {slot.trainerName ? ` · ${slot.trainerName}` : ''}
        </div>
      </div>
      <div className="row-end">
        <div>{formatPrice(slot.priceMinor)}</div>
        <div className="muted">{availability(slot)}</div>
        <BookSlotButton slot={slot} />
      </div>
    </li>
  );
}

function availability(slot: Slot): string {
  if (!slot.sectionId) return slot.freePlaces === 0 ? 'Already rented' : 'Exclusive use';
  return `${slot.freePlaces} of ${slot.capacity} places free`;
}
