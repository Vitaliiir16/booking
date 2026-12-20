import { useState } from 'react';
import { Link } from 'react-router';
import { useMyBookings, type Booking } from '../api/bookings';
import { LIST_PAGE_SIZE } from '../api/client';
import { BookingStatus } from '../components/BookingStatus';
import { FilterSelect } from '../components/FilterSelect';
import { Loaded } from '../components/Loaded';
import { PagedRows } from '../components/PagedRows';
import { priceLineText } from '../lib/booking';
import { formatDay, formatTimeRange } from '../lib/format';
import { PageTitle } from '../components/PageTitle';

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
    offset: page ? String(page * LIST_PAGE_SIZE) : undefined,
  });

  function changeStatus(value: string) {
    setStatus(value);
    setPage(0);
  }

  return (
    <section>
      <PageTitle title="My bookings" />
      <h1>My bookings</h1>
      <div className="filters">
        <FilterSelect label="Status" value={status} options={STATUS_OPTIONS} onChange={changeStatus} />
      </div>
      <Loaded query={query}>
        {(bookings) => (
          <PagedRows
            items={bookings}
            page={page}
            onPage={setPage}
            empty={
              status ? (
                <p>No bookings with this status.</p>
              ) : (
                <>
                  <p>You have no bookings yet.</p>
                  <p>
                    Pick a slot in <Link to="/">Sections</Link> or <Link to="/halls">Halls</Link>.
                  </p>
                </>
              )
            }
            row={(booking) => <BookingRow booking={booking} />}
          />
        )}
      </Loaded>
    </section>
  );
}

function BookingRow({ booking }: { booking: Booking }) {
  const { slot } = booking;
  return (
    <li className="row">
      <div>
        <Link to={`/bookings/${booking.id}`} className="row-title">
          {formatDay(slot.startsAt)}, {formatTimeRange(slot.startsAt, slot.endsAt)}
        </Link>
        <div className="muted">
          {slot.sectionName ?? 'Whole hall rental'} · {slot.hallName}, {slot.centerName}
        </div>
      </div>
      <div className="row-end">
        <BookingStatus booking={booking} />
        <div className="muted">{priceLineText(booking)}</div>
      </div>
    </li>
  );
}
