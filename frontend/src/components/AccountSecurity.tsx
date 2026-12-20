import { useState, type FormEvent } from 'react';
import { useChangePassword, useGenerateRecoveryKey, useRecoveryKeyStatus } from '../api/auth';
import { ApiError } from '../api/client';
import { formatDateTime } from '../lib/format';
import { FormError } from './FormError';
import { PASSWORD_MAX, isNewPasswordValid } from '../lib/password-policy';
import { NewPasswordFields } from './NewPasswordFields';
import { RecoveryKeyPanel } from './RecoveryKeyPanel';

/** Password change and recovery key of the signed-in account. */
export function AccountSecurity() {
  return (
    <section aria-labelledby="security-title">
      <h2 id="security-title">Account security</h2>
      <ChangePasswordForm />
      <RecoveryKeySection />
    </section>
  );
}

function ChangePasswordForm() {
  const change = useChangePassword();
  // The key survives a password change; say so only when this account has one.
  const keyExists = useRecoveryKeyStatus().data?.exists === true;
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  // On success the server has ended every session, this one too: the app goes to Sign in by itself.
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!isNewPasswordValid(password, confirm)) return;
    void change.run({ currentPassword: current, newPassword: password, keyExists });
  }

  return (
    <form onSubmit={submit} className="form security-form" aria-labelledby="change-password-title">
      <h3 id="change-password-title">Change password</h3>
      <p className="hint">
        You will be signed out on every device and sign in again with the new password.
        {keyExists && ' Your recovery key stays valid.'}
      </p>
      <label>
        Current password
        <input type="password" autoComplete="current-password" required maxLength={PASSWORD_MAX} value={current} onChange={(e) => setCurrent(e.target.value)} />
      </label>
      <NewPasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
      <FormError error={change.error} />
      <button type="submit" disabled={change.pending || !isNewPasswordValid(password, confirm)}>
        {change.pending ? 'Changing...' : 'Change password'}
      </button>
    </form>
  );
}

function RecoveryKeySection() {
  const status = useRecoveryKeyStatus();
  const generate = useGenerateRecoveryKey();
  const [password, setPassword] = useState('');
  // Shown once, kept only here; Continue discards it.
  const [shownKey, setShownKey] = useState<string | null>(null);
  const exists = status.data?.exists === true;
  const label = exists ? 'Generate new recovery key' : 'Create recovery key';

  if (shownKey) {
    return (
      <RecoveryKeyPanel
        recoveryKey={shownKey}
        title={exists ? 'Your new recovery key' : 'Your recovery key'}
        intro={exists ? 'The previous key no longer works.' : undefined}
        onContinue={() => setShownKey(null)}
      />
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const issued = await generate.run({ currentPassword: password });
    if (issued) {
      setPassword('');
      setShownKey(issued);
    }
  }

  const lostAnswer = generate.error instanceof ApiError && generate.error.status === 0;

  return (
    <form onSubmit={(e) => void submit(e)} className="form security-form" aria-labelledby="recovery-key-section-title">
      <h3 id="recovery-key-section-title">Recovery key</h3>
      <p role="status">
        {status.isPending && 'Checking...'}
        {status.isError && 'Could not check the recovery key.'}
        {status.data && (status.data.createdAt ? `Created on ${formatDateTime(status.data.createdAt)}` : 'No recovery key yet')}
      </p>
      <p className="hint">
        {exists
          ? 'A new key replaces the current one at once. The current key stops working.'
          : 'With a recovery key you can set a new password if you forget it.'}
      </p>
      <label>
        Current password
        <input type="password" autoComplete="current-password" required maxLength={PASSWORD_MAX} value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {lostAnswer ? (
        <p role="alert" className="error">
          We could not confirm the result. Check the date above: if it did not change, try again; if it did, generate another key.
        </p>
      ) : (
        <FormError error={generate.error} />
      )}
      <button type="submit" disabled={generate.pending}>
        {generate.pending ? 'Working...' : label}
      </button>
    </form>
  );
}
