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
import { ListEmpty } from '../../components/admin/ListEmpty';
import { TableWrap } from '../../components/admin/TableWrap';
import { formatDateTime } from '../../lib/format';
import { useUrlFilters } from '../../lib/url-filters';
import { PageTitle } from '../../components/PageTitle';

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
      <PageTitle title="Administration: Customers" />
      <h2>Customers</h2>
      <p className="hint">
        A new card applies to bookings confirmed afterwards. Confirmed bookings keep their price and points.
      </p>
      <div className="filters">
        <SearchField label="Name or e-mail" value={search} onSearch={(text) => filters.set({ search: text })} />
        <FilterSelect label="Role" value={role} options={ROLE_OPTIONS} onChange={(value) => filters.set({ role: value })} />
        <FilterSelect label="Card" value={tier} options={LOYALTY_TIERS} onChange={(value) => filters.set({ tier: value })} />
      </div>
      <Loaded query={query}>
        {({ items, total }) =>
          items.length === 0 ? (
            <ListEmpty
              total={total}
              filtered={filters.active}
              noun="users"
              onLastPage={() => filters.setPage(lastPage(total))}
              onClear={filters.clear}
            />
          ) : (
            <>
              <p className="list-meta" aria-live="polite">
                {total} {total === 1 ? 'user' : 'users'}
              </p>
              <TableWrap label="Customers">
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Registered</th>
                    <th scope="col">Bookings</th>
                    <th scope="col">Card</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((user) => (
                    <CustomerRow key={user.id} user={user} />
                  ))}
                </tbody>
              </TableWrap>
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
    <tr>
      <td>
        <span className="row-title">{user.name}</span>
        {user.role === 'ADMIN' && <span className="muted"> · Administrator</span>}
        <div className="cell-secondary">{user.email}</div>
      </td>
      <td data-label="Registered">{formatDateTime(user.createdAt)}</td>
      <td data-label="Bookings">
        <Link to={`/admin/bookings?userId=${user.id}`} aria-label={`View bookings of ${user.name}`}>
          View
        </Link>
      </td>
      <td data-label="Card" className="wide">
        <form onSubmit={submit} className="inline-controls">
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
          <button type="submit" className="compact" disabled={!changed || setTier.isPending}>
            {setTier.isPending ? 'Saving...' : 'Save'}
          </button>
        </form>
        <FormError error={setTier.error} />
      </td>
    </tr>
  );
}
