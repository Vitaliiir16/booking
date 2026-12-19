import { useState } from 'react';
import { Link } from 'react-router';
import { BOOKING_PAGE_SIZE, useMyBookings, type Booking } from '../api/bookings';
import { FilterSelect } from '../components/FilterSelect';
import { Loaded } from '../components/Loaded';
import { Pager } from '../components/Pager';
import { formatDay, formatPrice, formatTimeRange } from '../lib/format';
import { statusText } from '../lib/booking';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const;

export function MyBookingsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const query = useMyBookings({
    status: status || undefined,
    offset: page ? String(page * BOOKING_PAGE_SIZE) : undefined,
  });

  function changeStatus(value: string) {
    setStatus(value);
    setPage(0);
  }

  return (
    <section>
      <h1>My bookings</h1>
      <div className="filters">
        <FilterSelect label="Status" value={status} options={STATUS_OPTIONS} onChange={changeStatus} />
      </div>
      <Loaded query={query}>
        {(bookings) =>
          bookings.length === 0 ? (
            <>
              <p className="muted">
                {page ? 'No more bookings.' : status ? 'No bookings with this status.' : 'You have no bookings yet.'}
              </p>
              {!page && !status && (
                <p>
                  Pick a slot in <Link to="/">Sections</Link> or <Link to="/halls">Halls</Link>.
                </p>
              )}
              <Pager page={page} count={0} pageSize={BOOKING_PAGE_SIZE} onPage={setPage} />
            </>
          ) : (
            <>
              <ul className="rows">
                {bookings.map((booking) => (
                  <BookingRow key={booking.id} booking={booking} />
                ))}
              </ul>
              <Pager page={page} count={bookings.length} pageSize={BOOKING_PAGE_SIZE} onPage={setPage} />
            </>
          )
        }
      </Loaded>
    </section>
  );
}

function BookingRow({ booking }: { booking: Booking }) {
  const { slot } = booking;
  return (
    <li className="row">
      <div>
        <Link to={`/bookings/${booking.id}`}>
          <strong>
            {formatDay(slot.startsAt)}, {formatTimeRange(slot.startsAt, slot.endsAt)}
          </strong>
        </Link>
        <div className="muted">
          {slot.sectionName ?? 'Whole hall rental'} · {slot.hallName}, {slot.centerName}
        </div>
      </div>
      <div className="row-end">
        <div>{statusText(booking)}</div>
        <div className="muted">{formatPrice(slot.priceMinor)}</div>
      </div>
    </li>
  );
}
