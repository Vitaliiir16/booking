import { useState } from 'react';
import { LIST_PAGE_SIZE } from '../api/client';
import { useSlots, type Slot } from '../api/catalog';
import { formatDay, formatPrice, formatTimeRange } from '../lib/format';
import { BookSlotButton } from './BookSlotButton';
import { Loaded } from './Loaded';
import { PagedRows } from './PagedRows';

/** Upcoming slots of one hall or section, optionally narrowed to a day. */
export function SlotList({ hallId, sectionId }: { hallId?: string; sectionId?: string }) {
  const [date, setDate] = useState('');
  const [page, setPage] = useState(0);
  const query = useSlots({
    hallId,
    sectionId,
    date: date || undefined,
    offset: page ? String(page * LIST_PAGE_SIZE) : undefined,
  });

  function changeDate(value: string) {
    setDate(value);
    setPage(0);
  }

  return (
    <section aria-labelledby="slots-heading">
      <h2 id="slots-heading">Upcoming slots</h2>
      <div className="day-filter">
        <label className="inline-field">
          Day
          <input type="date" value={date} onChange={(event) => changeDate(event.target.value)} />
        </label>
        {date && (
          <button type="button" className="link-button" onClick={() => changeDate('')}>
            Show all days
          </button>
        )}
      </div>
      <Loaded query={query}>
        {(slots) => (
          <PagedRows
            items={slots}
            page={page}
            onPage={setPage}
            empty={<p>No upcoming slots{date ? ' on this day' : ''}.</p>}
            row={(slot) => <SlotRow slot={slot} showSection={!sectionId} />}
          />
        )}
      </Loaded>
    </section>
  );
}

function SlotRow({ slot, showSection }: { slot: Slot; showSection: boolean }) {
  const what = slot.sectionName ?? 'Whole hall rental';
  return (
    <li className="row">
      <div>
        <div className="row-title">
          {formatDay(slot.startsAt)}, {formatTimeRange(slot.startsAt, slot.endsAt)}
        </div>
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
