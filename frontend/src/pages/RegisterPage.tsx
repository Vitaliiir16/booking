import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useCurrentUser, useRegister } from '../api/auth';
import { ApiError } from '../api/client';
import { FormError } from '../components/FormError';
import { PageTitle } from '../components/PageTitle';
import { RecoveryKeyPanel } from '../components/RecoveryKeyPanel';
import { PASSWORD_MAX, PASSWORD_MIN } from '../lib/password-policy';

export function RegisterPage() {
  const { data: user } = useCurrentUser();
  const register = useRegister();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Shown once, kept only here. The account is already signed in while the key is on screen.
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null);

  if (recoveryKey) {
    return (
      <>
        <PageTitle title="Your recovery key" />
        <RecoveryKeyPanel
          recoveryKey={recoveryKey}
          standalone
          title="Your account is ready"
          intro="Save this recovery key now. If you forget your password, it is the only way back into your account."
          onContinue={() => void navigate('/', { replace: true })}
        />
      </>
    );
  }
  if (user) return <Navigate to="/" replace />;

  // No answer, or a server error: the account may exist although the key was never shown.
  const unconfirmed = register.error instanceof ApiError && (register.error.status === 0 || register.error.status >= 500);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const issued = await register.run({ name, email, password });
    if (issued) setRecoveryKey(issued);
  }

  return (
    <section className="narrow">
      <PageTitle title="Create an account" />
      <h1>Create an account</h1>
      <form onSubmit={(e) => void submit(e)} className="form">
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
          <input type="password" autoComplete="new-password" required minLength={PASSWORD_MIN} maxLength={PASSWORD_MAX} value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="hint">At least {PASSWORD_MIN} characters</span>
        </label>
        {unconfirmed ? (
          <p role="alert" className="error">
            We could not confirm the result. Your account may have been created. Try to <Link to="/login">sign in</Link> with
            this email and password. If that works, create a recovery key under Account security in your profile.
          </p>
        ) : (
          <FormError error={register.error} />
        )}
        <button type="submit" disabled={register.pending}>
          {register.pending ? 'Creating account...' : 'Register'}
        </button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </section>
  );
}
