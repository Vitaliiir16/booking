import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useCurrentUser, useResetPassword } from '../api/auth';
import { ApiError } from '../api/client';
import { FormError } from '../components/FormError';
import { NewPasswordFields } from '../components/NewPasswordFields';
import { PageTitle } from '../components/PageTitle';
import { RecoveryKeyPanel } from '../components/RecoveryKeyPanel';
import { isNewPasswordValid } from '../lib/password-policy';

const NOT_CONFIRMED =
  'We could not confirm the result. Try to sign in with the new password. If that works, create a new recovery key in your profile.';

export function ResetPasswordPage() {
  const { data: user } = useCurrentUser();
  const reset = useResetPassword();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  // The NEW key, shown once; it exists only in this state.
  const [newKey, setNewKey] = useState<string | null>(null);

  if (newKey) {
    return (
      <>
        <PageTitle title="New recovery key" />
        <RecoveryKeyPanel
          recoveryKey={newKey}
          standalone
          title="Your password was changed"
          intro="Every device was signed out. The key you used no longer works: this is your new recovery key."
          continueLabel="Continue to sign in"
          onContinue={() =>
            void navigate('/login', { replace: true, state: { notice: 'Your password was changed. Sign in with the new password.' } })
          }
        />
      </>
    );
  }
  if (user) return <Navigate to="/profile" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!isNewPasswordValid(password, confirm)) return;
    const issued = await reset.run({ email, recoveryKey, newPassword: password });
    if (issued) setNewKey(issued);
  }

  // A network failure may have come after the server did the work: say so instead of "failed".
  const lostAnswer = reset.error instanceof ApiError && reset.error.status === 0;

  return (
    <section className="narrow">
      <PageTitle title="Reset password" />
      <h1>Reset password</h1>
      <form onSubmit={(e) => void submit(e)} className="form">
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Recovery key
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            required
            value={recoveryKey}
            onChange={(e) => setRecoveryKey(e.target.value)}
          />
          <span className="hint">The key you were shown when you registered or created it in your profile</span>
        </label>
        <NewPasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
        {lostAnswer ? (
          <p role="alert" className="error">
            {NOT_CONFIRMED} <Link to="/login">Sign in</Link>
          </p>
        ) : (
          <FormError error={reset.error} />
        )}
        <button type="submit" disabled={reset.pending || !isNewPasswordValid(password, confirm)}>
          {reset.pending ? 'Resetting...' : 'Reset password'}
        </button>
      </form>
      <p className="muted">
        <Link to="/login">Back to sign in</Link>
      </p>
    </section>
  );
}
