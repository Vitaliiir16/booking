import { useState, type FormEvent } from 'react';
import { useAdminCreate, useAdminPlans, useAdminUpdate } from '../../api/admin';
import { MEMBERSHIP_TYPES, type MembershipPlan, type MembershipType } from '../../api/memberships';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';
import { AddPanel, AdminRow } from '../../components/admin/AdminRow';
import { formatPrice, labelOf, toMinor } from '../../lib/format';
import { PageTitle } from '../../components/PageTitle';

export function AdminPlansPage() {
  const query = useAdminPlans();

  return (
    <section>
      <PageTitle title="Administration: Passes" />
      <h2>Passes</h2>
      <p className="hint">
        Changes apply to passes bought afterwards. A pass that was already bought keeps its price and period.
      </p>
      <AddPanel title="Add plan">
        <PlanForm />
      </AddPanel>
      <Loaded query={query}>
        {(plans) => (
          <ul className="rows">
            {plans.map((plan) => (
              <AdminRow
                key={plan.id}
                title={plan.name}
                meta={`${labelOf(MEMBERSHIP_TYPES, plan.type)} · ${formatPrice(plan.priceMinor)} · ${plan.validDays} days · ${plan.visitLimit === null ? 'unlimited visits' : `${plan.visitLimit} visit`}`}
                active={plan.active}
                id={plan.id}
                endpoint="/admin/membership-plans"
              >
                <PlanForm plan={plan} />
              </AdminRow>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}

function PlanForm({ plan }: { plan?: MembershipPlan }) {
  const create = useAdminCreate<MembershipPlan>('/admin/membership-plans');
  const update = useAdminUpdate<MembershipPlan>('/admin/membership-plans');
  const mutation = plan ? update : create;
  const [name, setName] = useState(plan?.name ?? '');
  const [type, setType] = useState<MembershipType>('MONTHLY');
  const [price, setPrice] = useState(plan ? String(plan.priceMinor / 100) : '');
  const [days, setDays] = useState(plan ? String(plan.validDays) : '30');

  function submit(event: FormEvent) {
    event.preventDefault();
    const fields = { name, priceMinor: toMinor(price), validDays: Number(days) };
    if (plan) update.mutate({ id: plan.id, changes: fields });
    else
      create.mutate(
        { ...fields, type },
        {
          onSuccess: () => {
            setName('');
            setPrice('');
          },
        },
      );
  }

  return (
    <form onSubmit={submit} className="form">
      <label>
        Name
        <input type="text" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {plan ? (
        <p className="hint">
          Type ({labelOf(MEMBERSHIP_TYPES, plan.type)}) cannot be changed. Deactivate the plan and add a new one.
        </p>
      ) : (
        <label>
          Type
          <select value={type} onChange={(e) => setType(e.target.value as MembershipType)}>
            {MEMBERSHIP_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Price (UAH)
        <input type="number" required min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label>
        Valid for (days)
        <input type="number" required min="1" max="366" step="1" value={days} onChange={(e) => setDays(e.target.value)} />
      </label>
      {!plan && <p className="hint">A single-visit plan allows one visit; the other types are unlimited.</p>}
      <FormError error={mutation.error} />
      <button type="submit" disabled={mutation.isPending}>
        {plan ? 'Save changes' : 'Add plan'}
      </button>
    </form>
  );
}
