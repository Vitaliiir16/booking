import { useId } from 'react';
import { Link } from 'react-router';
import { ADMIN_PAGE_SIZE, lastPage, useAdminBookings, type AdminBooking } from '../../api/admin';
import { BookingStatus } from '../../components/BookingStatus';
import { FilterSelect } from '../../components/FilterSelect';
import { Loaded } from '../../components/Loaded';
import { Pager } from '../../components/Pager';
import { ListEmpty } from '../../components/admin/ListEmpty';
import { SearchField } from '../../components/admin/SearchField';
import { TableWrap } from '../../components/admin/TableWrap';
import { fundingText } from '../../lib/booking';
import { formatDay, formatPrice, formatTimeRange } from '../../lib/format';
import { useUrlFilters } from '../../lib/url-filters';
import { PageTitle } from '../../components/PageTitle';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const;

export function AdminBookingsPage() {
  const filters = useUrlFilters(['status', 'userId', 'search', 'from', 'to'] as const);
  const { status, userId, search, from, to } = filters.values;
  // Both bounds are calendar days (YYYY-MM-DD), so a text comparison is a date comparison.
  // An inverted range is never sent: the server would answer 400 anyway.
  const rangeInverted = from !== '' && to !== '' && from > to;
  const query = useAdminBookings(
    {
      status: status || undefined,
      userId: userId || undefined,
      search: search || undefined,
      from: from || undefined,
      to: to || undefined,
      offset: filters.page ? String(filters.page * ADMIN_PAGE_SIZE) : undefined,
    },
    !rangeInverted,
  );

  return (
    <section>
      <PageTitle title="Administration: Bookings" />
      <h2>Bookings</h2>
      <p className="hint">All customers' bookings, read only. Dates are training days in Kyiv time.</p>
      <div className="filters">
        <FilterSelect label="Status" value={status} options={STATUS_OPTIONS} onChange={(value) => filters.set({ status: value })} />
        <SearchField label="Customer name or e-mail" value={search} onSearch={(text) => filters.set({ search: text })} />
        <DateFilter label="Training from" value={from} max={to} onChange={(value) => filters.set({ from: value })} />
        <DateFilter label="Training to" value={to} min={from} onChange={(value) => filters.set({ to: value })} />
      </div>
      {rangeInverted ? (
        <p role="alert" className="error">
          &ldquo;Training from&rdquo; is later than &ldquo;Training to&rdquo;. Change one of the dates.
        </p>
      ) : (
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
                <ListEmpty
                  total={total}
                  filtered={filters.active}
                  noun="bookings"
                  onLastPage={() => filters.setPage(lastPage(total))}
                  onClear={filters.clear}
                />
              ) : (
                <>
                  <p className="list-meta" aria-live="polite">
                    {total} {total === 1 ? 'booking' : 'bookings'}
                  </p>
                  <TableWrap label="Bookings">
                    <thead>
                      <tr>
                        <th scope="col">Training</th>
                        <th scope="col">Section</th>
                        <th scope="col">Customer</th>
                        <th scope="col">Status</th>
                        <th scope="col" className="num">
                          Price
                        </th>
                        <th scope="col">Funding</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((booking) => (
                        <BookingRow key={booking.id} booking={booking} />
                      ))}
                    </tbody>
                  </TableWrap>
                  <Pager page={filters.page} count={items.length} total={total} pageSize={ADMIN_PAGE_SIZE} onPage={filters.setPage} />
                </>
              )}
            </>
          )}
        </Loaded>
      )}
    </section>
  );
}

function DateFilter({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="date" value={value} min={min || undefined} max={max || undefined} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function BookingRow({ booking }: { booking: AdminBooking }) {
  const { slot, customer } = booking;
  return (
    <tr>
      <td>
        <Link to={`/admin/bookings/${booking.id}`}>
          {formatDay(slot.startsAt)}, {formatTimeRange(slot.startsAt, slot.endsAt)}
        </Link>
      </td>
      <td data-label="Section" className="wide">
        {slot.sectionName ?? 'Whole hall rental'}
        <div className="cell-secondary">
          {slot.hallName}, {slot.centerName}
        </div>
      </td>
      <td data-label="Customer" className="wide">
        {customer.name}
        <div className="cell-secondary">{customer.email}</div>
      </td>
      <td data-label="Status">
        <BookingStatus booking={booking} admin />
      </td>
      <td data-label="Price" className="num">
        {formatPrice(slot.priceMinor)}
      </td>
      <td data-label="Funding" className="wide">
        {fundingText(booking) ?? <span className="muted">{booking.status === 'CANCELLED' ? 'None' : 'Not paid yet'}</span>}
      </td>
    </tr>
  );
}
