import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ADMIN_PAGE_SIZE, lastPage, useAdminCustomers } from '../../api/admin';
import type { UserProfile } from '../../api/auth';
import { LOYALTY_TIERS, useSetTier, type LoyaltyTier } from '../../api/loyalty';
import { FilterSelect } from '../../components/FilterSelect';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';
import { Pager } from '../../components/Pager';
import { SearchField } from '../../components/admin/SearchField';
import { formatDateTime } from '../../lib/format';
import { useUrlFilters } from '../../lib/url-filters';

const ROLE_OPTIONS = [
  { value: 'CUSTOMER', label: 'Customers' },
  { value: 'ADMIN', label: 'Administrators' },
] as const;

export function AdminCustomersPage() {
  const filters = useUrlFilters(['search', 'role', 'tier'] as const);
  const { search, role, tier } = filters.values;
  const query = useAdminCustomers({
    search: search || undefined,
    role: role || undefined,
    tier: tier || undefined,
    offset: filters.page ? String(filters.page * ADMIN_PAGE_SIZE) : undefined,
  });

  return (
    <section>
      <h2>Customers</h2>
      <p className="hint">
        A new card applies to bookings confirmed afterwards. Bookings that are already confirmed keep their price and
        points.
      </p>
      <div className="filters">
        <SearchField label="Name or e-mail" value={search} onSearch={(text) => filters.set({ search: text })} />
        <FilterSelect label="Role" value={role} options={ROLE_OPTIONS} onChange={(value) => filters.set({ role: value })} />
        <FilterSelect label="Card" value={tier} options={LOYALTY_TIERS} onChange={(value) => filters.set({ tier: value })} />
      </div>
      <Loaded query={query}>
        {({ items, total }) =>
          items.length === 0 ? (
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
                  No users match these filters.{' '}
                  <button type="button" className="link-button" onClick={filters.clear}>
                    Clear filters
                  </button>
                </>
              ) : (
                'No users yet.'
              )}
            </p>
          ) : (
            <>
              <p className="muted" aria-live="polite">
                {total} {total === 1 ? 'user' : 'users'}
              </p>
              <ul className="rows">
                {items.map((user) => (
                  <CustomerRow key={user.id} user={user} />
                ))}
              </ul>
              <Pager page={filters.page} count={items.length} total={total} pageSize={ADMIN_PAGE_SIZE} onPage={filters.setPage} />
            </>
          )
        }
      </Loaded>
    </section>
  );
}

function CustomerRow({ user }: { user: UserProfile }) {
  const setTier = useSetTier(user.id);
  // Only what the admin picked is kept here; without a pick the select follows the server, so a
  // card changed by another admin shows up after the list refreshes.
  const [picked, setPicked] = useState<LoyaltyTier | null>(null);
  const tier = picked ?? user.loyaltyTier;
  const changed = tier !== user.loyaltyTier;

  function submit(event: FormEvent) {
    event.preventDefault();
    setTier.mutate(tier, { onSuccess: () => setPicked(null) });
  }

  return (
    <li className="row row-block">
      <form onSubmit={submit} className="row-main">
        <div>
          <strong>{user.name}</strong>
          {user.role === 'ADMIN' && <span className="status-off"> · Administrator</span>}
          <div className="muted">{user.email}</div>
          <div className="muted">
            Registered {formatDateTime(user.createdAt)} · <Link to={`/admin/bookings?userId=${user.id}`}>Bookings</Link>
          </div>
        </div>
        <div className="inline-controls">
          <select
            aria-label={`Card of ${user.name}`}
            value={tier}
            onChange={(event) => setPicked(event.target.value as LoyaltyTier)}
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
