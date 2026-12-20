import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useCurrentUser, useLogin } from '../api/auth';
import { clearSignInNotice } from '../api/session';
import { FormError } from '../components/FormError';
import { PageTitle } from '../components/PageTitle';

export function LoginPage() {
  const { data: user } = useCurrentUser();
  const login = useLogin();
  const location = useLocation();
  const state = location.state as { from?: string; notice?: string } | null;
  const navigate = useNavigate();
  const from = state?.from ?? '/';
  // The notice is read once into this component and removed from the history entry, so a reload
  // or a return to this entry does not show it again.
  const [notice] = useState(state?.notice);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // The notice has been shown by now; it must not come back on a later visit.
  useEffect(clearSignInNotice, []);
  useEffect(() => {
    if (state?.notice) void navigate(location, { replace: true, state: state.from ? { from: state.from } : null });
  }, [state, location, navigate]);

  if (user) return <Navigate to={from} replace />;

  // On success the signed-in user appears in the cache and the redirect above takes over.
  function submit(event: FormEvent) {
    event.preventDefault();
    void login.run({ email, password });
  }

  return (
    <section className="narrow">
      <PageTitle title="Sign in" />
      <h1>Sign in</h1>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <form onSubmit={submit} className="form">
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <FormError error={login.error} />
        <button type="submit" disabled={login.pending}>
          {login.pending ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
      <p className="muted">
        <Link to="/reset-password">Forgot password?</Link>
      </p>
      <p className="muted">
        No account yet? <Link to="/register">Register</Link>
      </p>
    </section>
  );
}
