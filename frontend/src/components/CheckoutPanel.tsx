import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useCheckout, type Booking, type CheckoutInput } from '../api/bookings';
import { passCovering, useMyMemberships, type PaymentOutcome } from '../api/memberships';
import { formatPrice } from '../lib/format';
import { FormError } from './FormError';

/** Confirms a pending booking: free, with the active pass, or with a simulated payment. */
export function CheckoutPanel({ booking }: { booking: Booking }) {
  const { slot } = booking;
  const checkout = useCheckout(booking.id);
  const passes = useMyMemberships();
  const [funding, setFunding] = useState<'PAYMENT' | 'PASS'>('PAYMENT');
  const [outcome, setOutcome] = useState<PaymentOutcome>('APPROVE');
  const free = slot.priceMinor === 0;
  const passProblem = !slot.sectionId
    ? 'A pass pays for places in a section, not for renting a hall.'
    : passes.data && !passCovering(passes.data, slot.startsAt)
      ? 'You have no active pass that covers this slot.'
      : null;
  const chosen = passProblem ? 'PAYMENT' : funding;

  function submit(event: FormEvent) {
    event.preventDefault();
    const input: CheckoutInput = free
      ? {}
      : chosen === 'PASS'
        ? { funding: 'PASS' }
        : { funding: 'PAYMENT', paymentOutcome: outcome };
    checkout.mutate(input);
  }

  return (
    <form onSubmit={submit} className="form checkout">
      <h2>Checkout</h2>
      <p>
        Price: <strong>{formatPrice(slot.priceMinor)}</strong>. The server calculates the price and fixes it when the
        booking is confirmed.
      </p>
      {free ? (
        <p className="muted">This place is free. Confirming takes it.</p>
      ) : (
        <>
          <fieldset>
            <legend>Pay with</legend>
            <label className="checkbox">
              <input
                type="radio"
                name="funding"
                checked={chosen === 'PAYMENT'}
                onChange={() => setFunding('PAYMENT')}
              />
              Simulated payment
            </label>
            <label className="checkbox">
              <input
                type="radio"
                name="funding"
                checked={chosen === 'PASS'}
                disabled={passProblem !== null}
                onChange={() => setFunding('PASS')}
              />
              My pass
            </label>
            {passProblem && (
              <p className="hint">
                {passProblem} <Link to="/passes">Passes</Link>
              </p>
            )}
          </fieldset>
          {chosen === 'PAYMENT' && (
            <div className="field">
              <label htmlFor="payment-outcome">Result of the simulated payment</label>
              <select
                id="payment-outcome"
                value={outcome}
                onChange={(event) => setOutcome(event.target.value as PaymentOutcome)}
              >
                <option value="APPROVE">Approve</option>
                <option value="DECLINE">Decline</option>
              </select>
              <p className="hint">No real payment is made and no card details are asked for.</p>
            </div>
          )}
        </>
      )}
      <FormError error={checkout.error} />
      <button type="submit" disabled={checkout.isPending}>
        {checkout.isPending ? 'Confirming...' : free ? 'Confirm booking' : chosen === 'PASS' ? 'Confirm with pass' : 'Pay and confirm'}
      </button>
    </form>
  );
}
