import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useCurrentUser, useRegister } from '../api/auth';
import { FormError } from '../components/FormError';
import { PageTitle } from '../components/PageTitle';

export function RegisterPage() {
  const { data: user } = useCurrentUser();
  const register = useRegister();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (user) return <Navigate to="/" replace />;

  function submit(event: FormEvent) {
    event.preventDefault();
    register.mutate({ name, email, password }, { onSuccess: () => void navigate('/', { replace: true }) });
  }

  return (
    <section className="narrow">
      <PageTitle title="Create an account" />
      <h1>Create an account</h1>
      <form onSubmit={submit} className="form">
        <label>
          Name
          <input type="text" autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="hint">At least 8 characters</span>
        </label>
        <FormError error={register.error} />
        <button type="submit" disabled={register.isPending}>
          {register.isPending ? 'Creating account...' : 'Register'}
        </button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </section>
  );
}
