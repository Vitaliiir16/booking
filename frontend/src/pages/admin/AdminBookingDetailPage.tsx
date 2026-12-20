import { Link, useParams } from 'react-router';
import { useAdminBooking, type AdminBookingDetail } from '../../api/admin';
import { tierName } from '../../api/loyalty';
import { BookingStatus } from '../../components/BookingStatus';
import { Empty } from '../../components/Empty';
import { Loaded } from '../../components/Loaded';
import { PageTitle } from '../../components/PageTitle';
import { Status } from '../../components/Status';
import { chargedText } from '../../lib/booking';
import { formatDateTime, formatDay, formatPrice, formatTimeRange, labelOf } from '../../lib/format';
import { MEMBERSHIP_TYPES, PASS_STATE_LABEL } from '../../api/memberships';
import { sportName } from '../../lib/sports';

export function AdminBookingDetailPage() {
  const { id = '' } = useParams();
  const query = useAdminBooking(id);

  return (
    <Loaded query={query}>
      {(booking) => (
        <>
          <PageTitle title={`Administration: booking, ${booking.slot.sectionName ?? 'Whole hall rental'}`} />
          <p className="back">
            <Link to="/admin/bookings">Bookings</Link>
          </p>
          <BookingDetails booking={booking} />
        </>
      )}
    </Loaded>
  );
}

/** The pass as it is now: it may have been used up, have expired or been cancelled after this booking. */
function PassFacts({ pass }: { pass: NonNullable<AdminBookingDetail['pass']> }) {
  const typeLabel = labelOf(MEMBERSHIP_TYPES, pass.type);
  return (
    <>
      <dt>Pass</dt>
      <dd>{pass.planName.toLowerCase() === typeLabel.toLowerCase() ? pass.planName : `${pass.planName} (${typeLabel})`}</dd>
      <dt>Pass status now</dt>
      <dd>
        <Status tone={pass.state === 'ACTIVE' ? 'ok' : 'off'}>{PASS_STATE_LABEL[pass.state]}</Status>
        {pass.cancelledAt && ` on ${formatDateTime(pass.cancelledAt)}`}
      </dd>
      <dt>Pass valid until</dt>
      <dd>{formatDateTime(pass.expiresAt)}</dd>
      {pass.remainingVisits !== null && (
        <>
          <dt>Visits left now</dt>
          <dd>{pass.remainingVisits}</dd>
        </>
      )}
    </>
  );
}

function BookingDetails({ booking }: { booking: AdminBookingDetail }) {
  const { slot, customer, payments, pass, bonus } = booking;
  return (
    <>
      <h2>{slot.sectionName ?? 'Whole hall rental'}</h2>
      <p className="muted">{sportName(slot.sport)} · read only</p>
      <dl className="facts">
        <dt>Customer</dt>
        <dd>
          {customer.name} · {customer.email} · <Link to={`/admin/bookings?userId=${customer.id}`}>All bookings</Link>
        </dd>
        <dt>Status</dt>
        <dd>
          <BookingStatus booking={booking} admin />
        </dd>
        <dt>When</dt>
        <dd>
          {formatDay(slot.startsAt)}, {formatTimeRange(slot.startsAt, slot.endsAt)}
        </dd>
        <dt>Hall</dt>
        <dd>
          {slot.hallName}, {slot.centerName}
        </dd>
        {slot.trainerName && (
          <>
            <dt>Trainer</dt>
            <dd>{slot.trainerName}</dd>
          </>
        )}
        <dt>{booking.status === 'CONFIRMED' ? 'Price' : 'Slot price'}</dt>
        <dd>{formatPrice(slot.priceMinor)}</dd>
        {booking.status === 'CONFIRMED' && (
          <>
            <dt>Customer paid</dt>
            <dd>{chargedText(booking)}</dd>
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

      <h3>Payment</h3>
      {pass && (
        <dl className="facts">
          <PassFacts pass={pass} />
        </dl>
      )}
      {payments.length === 0 ? (
        <Empty>
          <p>{noPaymentReason(booking)}</p>
        </Empty>
      ) : (
        <ul className="rows">
          {payments.map((payment) => (
            <li key={payment.id} className="row">
              <div>
                <strong>{payment.status === 'SUCCEEDED' ? 'Approved' : 'Declined'}</strong>
                <div className="muted">
                  {formatDateTime(payment.createdAt)} · ref {payment.providerRef}
                </div>
              </div>
              <div className="row-end">{formatPrice(payment.amountMinor)}</div>
            </li>
          ))}
        </ul>
      )}

      <h3>Bonus points</h3>
      {bonus ? (
        <dl className="facts">
          <dt>Awarded</dt>
          <dd>+{bonus.points}</dd>
          <dt>Card at confirmation</dt>
          <dd>{tierName(bonus.tier)}</dd>
          <dt>Date</dt>
          <dd>{formatDateTime(bonus.awardedAt)}</dd>
        </dl>
      ) : (
        <Empty>
          <p>
            {booking.status === 'CONFIRMED' ? 'No bonus points (confirmed before the loyalty cards).' : 'None: the booking is not confirmed.'}
          </p>
        </Empty>
      )}
    </>
  );
}

/** Why the payment list is empty, so "No payment attempts" is never read as a missing payment. */
function noPaymentReason(booking: AdminBookingDetail): string {
  switch (booking.funding) {
    case 'PASS':
      return 'No payment attempts: a pass covered this booking.';
    case 'FREE':
      return 'No payment attempts: the place was free.';
    default:
      return booking.status === 'PENDING' ? 'No payment attempts yet.' : 'No payment attempts.';
  }
}
