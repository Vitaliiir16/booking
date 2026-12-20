import { useState, type FormEvent } from 'react';
import {
  PASS_STATE_LABEL,
  useBuyMembership,
  useCancelMembership,
  useMyMemberships,
  usePlans,
  type Membership,
  type MembershipPlan,
  type PassState,
  type PaymentOutcome,
} from '../api/memberships';
import { Empty } from '../components/Empty';
import { FormError } from '../components/FormError';
import { Loaded } from '../components/Loaded';
import { Status } from '../components/Status';
import { formatDateTime, formatPrice } from '../lib/format';
import { PageTitle } from '../components/PageTitle';

export function PassesPage() {
  const passes = useMyMemberships();

  return (
    <section>
      <PageTitle title="Passes" />
      <h1>Passes</h1>
      <p className="muted">
        A pass pays for places in sections, not for renting a hall. Payments are simulated: no card details are asked
        for and no money moves.
      </p>
      <Loaded query={passes}>
        {(list) => {
          const active = list.find((pass) => pass.state === 'ACTIVE');
          return (
            <>
              {active ? <ActivePass pass={active} /> : <BuyPass />}
              <History passes={list.filter((pass) => pass !== active)} />
            </>
          );
        }}
      </Loaded>
    </section>
  );
}

function PassState({ state }: { state: PassState }) {
  return <Status tone={state === 'ACTIVE' ? 'ok' : 'off'}>{PASS_STATE_LABEL[state]}</Status>;
}

function ActivePass({ pass }: { pass: Membership }) {
  const cancel = useCancelMembership(pass.id);
  return (
    <>
      <h2>Your active pass</h2>
      <dl className="facts">
        <dt>Plan</dt>
        <dd>{pass.planName}</dd>
        {pass.companyName && (
          <>
            <dt>Company</dt>
            <dd>{pass.companyName}</dd>
          </>
        )}
        <dt>Valid until</dt>
        <dd>{formatDateTime(pass.expiresAt)}</dd>
        <dt>Visits</dt>
        <dd>{pass.remainingVisits === null ? 'Unlimited' : `${pass.remainingVisits} left`}</dd>
        <dt>Paid</dt>
        <dd>{formatPrice(pass.pricePaidMinor)}</dd>
      </dl>
      <p className="muted">
        Choose &ldquo;My pass&rdquo; when you confirm a booking in a section. A limited pass loses a visit only when the
        booking is confirmed. Cancelling a pass does not refund it.
      </p>
      <FormError error={cancel.error} />
      <button type="button" className="secondary" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
        {cancel.isPending ? 'Cancelling...' : 'Cancel pass'}
      </button>
    </>
  );
}

function BuyPass() {
  const plans = usePlans();
  return (
    <>
      <h2>Buy a pass</h2>
      <Loaded query={plans}>
        {(list) =>
          list.length === 0 ? (
            <Empty>
              <p>No passes are on sale right now.</p>
            </Empty>
          ) : (
            <ul className="rows">
              {list.map((plan) => (
                <PlanRow key={plan.id} plan={plan} />
              ))}
            </ul>
          )
        }
      </Loaded>
    </>
  );
}

function PlanRow({ plan }: { plan: MembershipPlan }) {
  const buy = useBuyMembership();
  const [company, setCompany] = useState('');
  const [outcome, setOutcome] = useState<PaymentOutcome>('APPROVE');
  const corporate = plan.type === 'CORPORATE';

  function submit(event: FormEvent) {
    event.preventDefault();
    buy.mutate({ planId: plan.id, paymentOutcome: outcome, ...(corporate && { companyName: company }) });
  }

  return (
    <li className="row row-block">
      <div className="row-main">
        <div>
          <strong>{plan.name}</strong>
          <div className="muted">
            Valid {plan.validDays} days · {plan.visitLimit === null ? 'unlimited visits' : `${plan.visitLimit} visit`}
          </div>
        </div>
        <strong>{formatPrice(plan.priceMinor)}</strong>
      </div>
      <details className="edit">
        <summary>Buy</summary>
        <form onSubmit={submit} className="form">
          {corporate && (
            <label>
              Company name
              <input type="text" required maxLength={100} value={company} onChange={(e) => setCompany(e.target.value)} />
            </label>
          )}
          <label>
            Result of the simulated payment
            <select value={outcome} onChange={(e) => setOutcome(e.target.value as PaymentOutcome)}>
              <option value="APPROVE">Approve</option>
              <option value="DECLINE">Decline</option>
            </select>
          </label>
          <FormError error={buy.error} />
          <button type="submit" disabled={buy.isPending}>
            {buy.isPending ? 'Paying...' : `Pay ${formatPrice(plan.priceMinor)}`}
          </button>
        </form>
      </details>
    </li>
  );
}

function History({ passes }: { passes: Membership[] }) {
  if (passes.length === 0) return null;
  return (
    <>
      <h2>Earlier passes</h2>
      <ul className="rows">
        {passes.map((pass) => (
          <li key={pass.id} className="row">
            <div>
              <strong>{pass.planName}</strong>
              <div className="muted">
                Bought {formatDateTime(pass.createdAt)} · {formatPrice(pass.pricePaidMinor)}
              </div>
            </div>
            <div className="row-end">
              <PassState state={pass.state} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
