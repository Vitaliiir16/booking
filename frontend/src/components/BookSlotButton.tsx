import { Link, useLocation, useNavigate } from 'react-router';
import { useCurrentUser } from '../api/auth';
import { useCreateBooking } from '../api/bookings';
import type { Slot } from '../api/catalog';
import { describeSlot } from '../lib/format';
import { FormError } from './FormError';

/** Creates a pending booking and opens it. Guests are sent to sign in first. */
export function BookSlotButton({ slot }: { slot: Slot }) {
  const { data: user } = useCurrentUser();
  const create = useCreateBooking();
  const navigate = useNavigate();
  const location = useLocation();

  if (slot.freePlaces === 0) return <span className="muted">Fully booked</span>;
  if (!user) {
    return (
      <Link
        to="/login"
        state={{ from: location.pathname }}
        className="action-link"
        aria-label={`Sign in to book ${describeSlot(slot)}`}
      >
        Sign in to book
      </Link>
    );
  }
  return (
    <>
      <button
        type="button"
        className="compact"
        aria-label={`Book ${describeSlot(slot)}`}
        disabled={create.isPending}
        onClick={() => create.mutate(slot.id, { onSuccess: (booking) => void navigate(`/bookings/${booking.id}`) })}
      >
        {create.isPending ? 'Booking...' : 'Book'}
      </button>
      <FormError error={create.error} />
    </>
  );
}
