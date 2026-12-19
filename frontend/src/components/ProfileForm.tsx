import { useState, type FormEvent } from 'react';
import { useUpdateProfile, type UserProfile } from '../api/auth';
import { SPORTS, type Sport } from '../lib/sports';
import { FormError } from './FormError';

export function ProfileForm({ user }: { user: UserProfile }) {
  const update = useUpdateProfile();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [sports, setSports] = useState<Sport[]>(user.preferredSports);
  const [saved, setSaved] = useState(false);

  function toggleSport(sport: Sport) {
    setSaved(false);
    setSports((current) =>
      current.includes(sport) ? current.filter((s) => s !== sport) : [...current, sport],
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    update.mutate(
      { name, email, phone: phone.trim() === '' ? null : phone, preferredSports: sports },
      { onSuccess: () => setSaved(true) },
    );
  }

  return (
    <form onSubmit={submit} className="form">
      <label>
        Name
        <input type="text" required maxLength={100} value={name} onChange={(e) => { setSaved(false); setName(e.target.value); }} />
      </label>
      <label>
        Email
        <input type="email" required value={email} onChange={(e) => { setSaved(false); setEmail(e.target.value); }} />
      </label>
      <label>
        Phone
        <input type="tel" autoComplete="tel" value={phone} onChange={(e) => { setSaved(false); setPhone(e.target.value); }} />
        <span className="hint">Optional, for example +380 50 123 45 67</span>
      </label>
      <fieldset>
        <legend>Preferred sports</legend>
        <div className="checkbox-grid">
          {SPORTS.map((sport) => (
            <label key={sport.value} className="checkbox">
              <input type="checkbox" checked={sports.includes(sport.value)} onChange={() => toggleSport(sport.value)} />
              {sport.label}
            </label>
          ))}
        </div>
      </fieldset>
      <FormError error={update.error} />
      {saved && <p role="status">Profile saved</p>}
      <button type="submit" disabled={update.isPending}>
        {update.isPending ? 'Saving...' : 'Save changes'}
      </button>
    </form>
  );
}
