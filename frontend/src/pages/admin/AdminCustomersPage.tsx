import { useState, type FormEvent } from 'react';
import { useAdminCustomers } from '../../api/admin';
import type { UserProfile } from '../../api/auth';
import { LOYALTY_TIERS, useSetTier, type LoyaltyTier } from '../../api/loyalty';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';

export function AdminCustomersPage() {
  const query = useAdminCustomers();

  return (
    <section>
      <h2>Customers</h2>
      <p className="hint">
        A new card applies to bookings confirmed afterwards. Bookings that are already confirmed keep their price and
        points.
      </p>
      <Loaded query={query}>
        {(users) => (
          <ul className="rows">
            {users.map((user) => (
              <CustomerRow key={user.id} user={user} />
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}

function CustomerRow({ user }: { user: UserProfile }) {
  const setTier = useSetTier(user.id);
  const [tier, setTierValue] = useState<LoyaltyTier>(user.loyaltyTier);
  const changed = tier !== user.loyaltyTier;

  function submit(event: FormEvent) {
    event.preventDefault();
    setTier.mutate(tier);
  }

  return (
    <li className="row row-block">
      <form onSubmit={submit} className="row-main">
        <div>
          <strong>{user.name}</strong>
          {user.role === 'ADMIN' && <span className="status-off"> · Administrator</span>}
          <div className="muted">{user.email}</div>
        </div>
        <div className="inline-controls">
          <select
            aria-label={`Card of ${user.name}`}
            value={tier}
            onChange={(event) => setTierValue(event.target.value as LoyaltyTier)}
          >
            {LOYALTY_TIERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="submit" disabled={!changed || setTier.isPending}>
            {setTier.isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
      <FormError error={setTier.error} />
    </li>
  );
}
