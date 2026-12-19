import { useState, type FormEvent } from 'react';
import { useAdminCreate, useAdminHalls, useAdminSections, useAdminSlots, useAdminUpdate } from '../../api/admin';
import { SLOT_PAGE_SIZE, type Slot } from '../../api/catalog';
import { FormError } from '../../components/FormError';
import { Loaded } from '../../components/Loaded';
import { Pager } from '../../components/Pager';
import { AddPanel, AdminRow } from '../../components/admin/AdminRow';
import { formatDay, formatPrice, formatTimeRange, kyivLocalToIso, toMinor } from '../../lib/format';

export function AdminSlotsPage() {
  const halls = useAdminHalls();
  const [hallId, setHallId] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(0);
  const query = useAdminSlots({
    hallId: hallId || undefined,
    date: date || undefined,
    offset: page ? String(page * SLOT_PAGE_SIZE) : undefined,
  });

  function filter(change: () => void) {
    change();
    setPage(0);
  }

  return (
    <section>
      <h2>Slots</h2>
      <p className="hint">Times are Europe/Kyiv. Only upcoming slots are listed.</p>
      <AddPanel title="Add slot">
        <NewSlotForm />
      </AddPanel>
      <div className="filters">
        <div className="field">
          <label htmlFor="slot-hall">Hall</label>
          <select id="slot-hall" value={hallId} onChange={(e) => filter(() => setHallId(e.target.value))}>
            <option value="">Any</option>
            {(halls.data ?? []).map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.centerName})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="slot-date">Day</label>
          <input id="slot-date" type="date" value={date} onChange={(e) => filter(() => setDate(e.target.value))} />
        </div>
      </div>
      <Loaded query={query}>
        {(slots) =>
          slots.length === 0 ? (
            <>
              <p className="muted">{page ? 'No more slots.' : 'No upcoming slots.'}</p>
              <Pager page={page} count={0} onPage={setPage} />
            </>
          ) : (
            <>
              <ul className="rows">
                {slots.map((slot) => (
                  <AdminRow
                    key={slot.id}
                    title={`${formatDay(slot.startsAt)}, ${formatTimeRange(slot.startsAt, slot.endsAt)}`}
                    meta={`${slot.sectionName ?? 'Whole hall rental'} · ${slot.hallName}, ${slot.centerName} · ${slot.freePlaces} of ${slot.capacity} ${slot.capacity === 1 ? 'place' : 'places'} free · ${formatPrice(slot.priceMinor)}`}
                    active={slot.active}
                    id={slot.id}
                    endpoint="/admin/slots"
                  >
                    <EditSlotForm slot={slot} />
                  </AdminRow>
                ))}
              </ul>
            <Pager page={page} count={slots.length} onPage={setPage} />
            </>
          )
        }
      </Loaded>
    </section>
  );
}

function NewSlotForm() {
  const halls = useAdminHalls();
  const sections = useAdminSections();
  const create = useAdminCreate<Slot>('/admin/slots');
  const [hallId, setHallId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [capacity, setCapacity] = useState('10');
  const [price, setPrice] = useState('0');

  const hallSections = (sections.data ?? []).filter((s) => s.hallId === hallId && s.active);
  const rental = sectionId === '';

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate({
      hallId,
      sectionId: sectionId || undefined,
      startsAt: kyivLocalToIso(startsAt),
      endsAt: kyivLocalToIso(endsAt),
      capacity: rental ? 1 : Number(capacity),
      priceMinor: toMinor(price),
    });
  }

  return (
    <form onSubmit={submit} className="form">
      <label>
        Hall
        <select
          required
          value={hallId}
          onChange={(e) => {
            setHallId(e.target.value);
            setSectionId('');
          }}
        >
          <option value="">Choose a hall</option>
          {(halls.data ?? [])
            .filter((h) => h.active)
            .map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.centerName})
              </option>
            ))}
        </select>
      </label>
      <label>
        Section
        <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} disabled={!hallId}>
          <option value="">Whole hall rental</option>
          {hallSections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Starts
        <input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
      </label>
      <label>
        Ends
        <input type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
      </label>
      <label>
        Places
        <input
          type="number"
          required
          min={1}
          max={1000}
          step={1}
          value={rental ? '1' : capacity}
          disabled={rental}
          onChange={(e) => setCapacity(e.target.value)}
        />
        {rental && <span className="hint">A whole-hall rental has one place.</span>}
      </label>
      <label>
        Price per place (UAH)
        <input type="number" required min={0} step={0.01} value={price} onChange={(e) => setPrice(e.target.value)} />
        <span className="hint">0 makes the slot free.</span>
      </label>
      <FormError error={create.error} />
      <button type="submit" disabled={create.isPending}>
        Add slot
      </button>
    </form>
  );
}

function EditSlotForm({ slot }: { slot: Slot }) {
  const update = useAdminUpdate<Slot>('/admin/slots');
  const [capacity, setCapacity] = useState(String(slot.capacity));
  const [price, setPrice] = useState(String(slot.priceMinor / 100));

  function submit(event: FormEvent) {
    event.preventDefault();
    update.mutate({
      id: slot.id,
      changes: { capacity: slot.sectionId ? Number(capacity) : 1, priceMinor: toMinor(price) },
    });
  }

  return (
    <form onSubmit={submit} className="form">
      <p className="hint">Time and hall cannot be changed. Deactivate the slot and add a new one.</p>
      {slot.sectionId && (
        <label>
          Places
          <input type="number" required min={1} max={1000} step={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        </label>
      )}
      <label>
        Price per place (UAH)
        <input type="number" required min={0} step={0.01} value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <FormError error={update.error} />
      <button type="submit" disabled={update.isPending}>
        Save changes
      </button>
    </form>
  );
}
