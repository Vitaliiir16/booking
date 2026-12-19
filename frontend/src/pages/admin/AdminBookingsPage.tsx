import { useId } from 'react';
import { Link } from 'react-router';
import { ADMIN_PAGE_SIZE, lastPage, useAdminBookings, type AdminBooking } from '../../api/admin';
import { FilterSelect } from '../../components/FilterSelect';
import { Loaded } from '../../components/Loaded';
import { Pager } from '../../components/Pager';
import { SearchField } from '../../components/admin/SearchField';
import { adminStatusText, fundingText } from '../../lib/booking';
import { formatDay, formatPrice, formatTimeRange } from '../../lib/format';
import { useUrlFilters } from '../../lib/url-filters';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const;

export function AdminBookingsPage() {
  const filters = useUrlFilters(['status', 'userId', 'search', 'from', 'to'] as const);
  const { status, userId, search, from, to } = filters.values;
  const query = useAdminBookings({
    status: status || undefined,
    userId: userId || undefined,
    search: search || undefined,
    from: from || undefined,
    to: to || undefined,
    offset: filters.page ? String(filters.page * ADMIN_PAGE_SIZE) : undefined,
  });

  return (
    <section>
      <h2>Bookings</h2>
      <p className="hint">All customers' bookings, read only. Dates are training days (Kyiv time).</p>
      <div className="filters">
        <FilterSelect label="Status" value={status} options={STATUS_OPTIONS} onChange={(value) => filters.set({ status: value })} />
        <SearchField label="Customer name or e-mail" value={search} onSearch={(text) => filters.set({ search: text })} />
        <DateFilter label="Training from" value={from} onChange={(value) => filters.set({ from: value })} />
        <DateFilter label="Training to" value={to} onChange={(value) => filters.set({ to: value })} />
      </div>
      <Loaded query={query}>
        {({ items, total }) => (
          <>
            {userId && (
              <p className="muted">
                Only bookings of {items[0]?.customer.name ?? 'one customer'}.{' '}
                <button type="button" className="link-button" onClick={() => filters.set({ userId: '' })}>
                  Show everyone
                </button>
              </p>
            )}
            {items.length === 0 ? (
              <p className="muted">
                {total > 0 ? (
                  <>
                    This page is empty.{' '}
                    <button type="button" className="link-button" onClick={() => filters.setPage(lastPage(total))}>
                      Go to the last page
                    </button>
                  </>
                ) : filters.active ? (
                  <>
                    No bookings match these filters.{' '}
                    <button type="button" className="link-button" onClick={filters.clear}>
                      Clear filters
                    </button>
                  </>
                ) : (
                  'No bookings yet.'
                )}
              </p>
            ) : (
              <>
                <p className="muted" aria-live="polite">
                  {total} {total === 1 ? 'booking' : 'bookings'}
                </p>
                <ul className="rows">
                  {items.map((booking) => (
                    <BookingRow key={booking.id} booking={booking} />
                  ))}
                </ul>
                <Pager page={filters.page} count={items.length} total={total} pageSize={ADMIN_PAGE_SIZE} onPage={filters.setPage} />
              </>
            )}
          </>
        )}
      </Loaded>
    </section>
  );
}

function DateFilter({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function BookingRow({ booking }: { booking: AdminBooking }) {
  const { slot, customer } = booking;
  return (
    <li className="row">
      <div>
        <Link to={`/admin/bookings/${booking.id}`}>
          <strong>
            {formatDay(slot.startsAt)}, {formatTimeRange(slot.startsAt, slot.endsAt)}
          </strong>
        </Link>
        <div className="muted">
          {slot.sectionName ?? 'Whole hall rental'} · {slot.hallName}, {slot.centerName}
        </div>
        <div className="muted">
          {customer.name} · {customer.email}
        </div>
      </div>
      <div className="row-end">
        <div>{adminStatusText(booking)}</div>
        <div className="muted">
          {formatPrice(slot.priceMinor)}
          {booking.funding && booking.funding !== 'FREE' && ` · ${fundingText(booking)}`}
        </div>
      </div>
    </li>
  );
}
