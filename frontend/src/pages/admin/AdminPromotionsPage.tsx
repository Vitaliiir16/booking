import { useState, type FormEvent } from 'react';
import { useAdminCreate, useAdminPromotions, useAdminUpdate } from '../../api/admin';
import type { Promotion } from '../../api/offers';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';
import { AddPanel, AdminRow } from '../../components/admin/AdminRow';
import { PublishButton } from '../../components/admin/PublishButton';
import { formatDateTime, isoToKyivLocal, kyivLocalToIso } from '../../lib/format';
import { SPORTS, sportName, type Sport } from '../../lib/sports';
import { PageTitle } from '../../components/PageTitle';

const DAY_MS = 86_400_000;

export function AdminPromotionsPage() {
  const query = useAdminPromotions();

  return (
    <section>
      <PageTitle title="Administration: Promotions" />
      <h2>Promotions</h2>
      <p className="hint">
        A promotion is information only and never changes a price. A new promotion is a draft: customers see it, and get a
        notification, only after you announce it. It is announced once. Times are Europe/Kyiv.
      </p>
      <AddPanel title="Add promotion">
        <PromotionForm />
      </AddPanel>
      <Loaded query={query}>
        {(promotions) => (
          <ul className="rows">
            {promotions.map((promotion) => (
              <AdminRow
                key={promotion.id}
                title={promotion.title}
                meta={meta(promotion)}
                active={promotion.active}
                id={promotion.id}
                endpoint="/admin/promotions"
                actions={
                  !promotion.publishedAt && promotion.active ? (
                    <PublishButton endpoint="/admin/promotions" id={promotion.id} />
                  ) : null
                }
              >
                <PromotionForm promotion={promotion} />
              </AdminRow>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}

function meta(promotion: Promotion): string {
  const audience = promotion.sport ? sportName(promotion.sport) : 'Everyone';
  const state = promotion.publishedAt ? `Announced ${formatDateTime(promotion.publishedAt)}` : 'Draft';
  return `${audience} · ${formatDateTime(promotion.startsAt)} – ${formatDateTime(promotion.endsAt)} · ${state}`;
}

function PromotionForm({ promotion }: { promotion?: Promotion }) {
  const create = useAdminCreate<Promotion>('/admin/promotions');
  const update = useAdminUpdate<Promotion>('/admin/promotions');
  const mutation = promotion ? update : create;
  const [title, setTitle] = useState(promotion?.title ?? '');
  const [description, setDescription] = useState(promotion?.description ?? '');
  const [sport, setSport] = useState<Sport | ''>('');
  const [startsAt, setStartsAt] = useState(() => isoToKyivLocal(promotion?.startsAt ?? new Date().toISOString()));
  const [endsAt, setEndsAt] = useState(() =>
    isoToKyivLocal(promotion?.endsAt ?? new Date(Date.now() + 30 * DAY_MS).toISOString()),
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    const shared = { title, description, startsAt: kyivLocalToIso(startsAt), endsAt: kyivLocalToIso(endsAt) };
    if (promotion) update.mutate({ id: promotion.id, changes: shared });
    else
      create.mutate(
        { ...shared, ...(sport ? { sport } : {}) },
        {
          onSuccess: () => {
            setTitle('');
            setDescription('');
          },
        },
      );
  }

  return (
    <form onSubmit={submit} className="form">
      <label>
        Title
        <input type="text" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label>
        Text
        <textarea rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      {promotion ? (
        <p className="hint">
          Sport ({promotion.sport ? sportName(promotion.sport) : 'everyone'}) cannot be changed. Deactivate the promotion and add a new one.
        </p>
      ) : (
        <label>
          Sport
          <select value={sport} onChange={(e) => setSport(e.target.value as Sport | '')}>
            <option value="">Everyone</option>
            {SPORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="hint">With a sport, only customers who prefer it are notified and see the offer.</span>
        </label>
      )}
      <label>
        Starts
        <input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
      </label>
      <label>
        Ends
        <input type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
      </label>
      <FormError error={mutation.error} />
      <button type="submit" disabled={mutation.isPending}>
        {promotion ? 'Save changes' : 'Add promotion'}
      </button>
    </form>
  );
}
