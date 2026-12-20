import { Link, useParams } from 'react-router';
import { useBooking, useCancelBooking, type Booking } from '../api/bookings';
import { BookingStatus } from '../components/BookingStatus';
import { CheckoutPanel } from '../components/CheckoutPanel';
import { FormError } from '../components/FormError';
import { Loaded } from '../components/Loaded';
import { PageTitle } from '../components/PageTitle';
import { chargedText } from '../lib/booking';
import { formatDateTime, formatDay, formatPrice, formatTimeRange } from '../lib/format';
import { sportName } from '../lib/sports';

export function BookingDetailPage() {
  const { id = '' } = useParams();
  const query = useBooking(id);

  return (
    <Loaded query={query} page>
      {(booking) => (
        <>
          <p className="back">
            <Link to="/bookings">My bookings</Link>
          </p>
          <BookingDetails booking={booking} />
        </>
      )}
    </Loaded>
  );
}

function BookingDetails({ booking }: { booking: Booking }) {
  const cancel = useCancelBooking(booking.id);
  const { slot } = booking;
  const confirmed = booking.status === 'CONFIRMED';

  return (
    <>
      <PageTitle title={`Booking: ${slot.sectionName ?? 'Whole hall rental'}`} />
      <h1>{slot.sectionName ?? 'Whole hall rental'}</h1>
      <p className="muted">{sportName(slot.sport)}</p>
      <dl className="facts">
        <dt>Status</dt>
        <dd>
          <BookingStatus booking={booking} />
        </dd>
        <dt>When</dt>
        <dd>
          {formatDay(slot.startsAt)}, {formatTimeRange(slot.startsAt, slot.endsAt)}
        </dd>
        <dt>Hall</dt>
        <dd>
          <Link to={`/halls/${slot.hallId}`}>{slot.hallName}</Link>, {slot.centerName}
        </dd>
        {slot.trainerName && (
          <>
            <dt>Trainer</dt>
            <dd>{slot.trainerName}</dd>
          </>
        )}
        <dt>{confirmed ? 'Price' : 'Slot price'}</dt>
        <dd>{formatPrice(slot.priceMinor)}</dd>
        {confirmed && (
          <>
            <dt>You paid</dt>
            <dd>{chargedText(booking)}</dd>
          </>
        )}
        {confirmed && booking.pointsAwarded !== null && (
          <>
            <dt>Bonus points</dt>
            <dd>
              +{booking.pointsAwarded} · <Link to="/loyalty">Loyalty</Link>
            </dd>
          </>
        )}
        <dt>Created</dt>
        <dd>{formatDateTime(booking.createdAt)}</dd>
        {booking.confirmedAt && (
          <>
            <dt>Confirmed</dt>
            <dd>{formatDateTime(booking.confirmedAt)}</dd>
          </>
        )}
        {booking.cancelledAt && (
          <>
            <dt>Cancelled</dt>
            <dd>{formatDateTime(booking.cancelledAt)}</dd>
          </>
        )}
      </dl>
      {confirmed && <p className="muted">Your place is taken. A confirmed booking cannot be cancelled.</p>}
      {booking.status === 'PENDING' && (
        <>
          <p className="muted">A pending booking does not hold a place. The place is taken when you confirm.</p>
          {slot.open ? <CheckoutPanel booking={booking} /> : <p className="error">This slot can no longer be booked.</p>}
          <FormError error={cancel.error} />
          <button type="button" className="secondary" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            {cancel.isPending ? 'Cancelling...' : 'Cancel booking'}
          </button>
        </>
      )}
    </>
  );
}
