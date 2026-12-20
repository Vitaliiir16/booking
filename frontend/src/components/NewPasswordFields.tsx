import { useId } from 'react';
import { PASSWORD_MAX, PASSWORD_MIN } from '../lib/password-policy';

/** New password and its repeat; the repeat is checked in the browser only. */
export function NewPasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
}: {
  password: string;
  confirm: string;
  onPassword: (value: string) => void;
  onConfirm: (value: string) => void;
}) {
  const mismatchId = useId();
  const mismatch = confirm !== '' && password !== confirm;
  return (
    <>
      <label>
        New password
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          value={password}
          onChange={(e) => onPassword(e.target.value)}
        />
        <span className="hint">At least {PASSWORD_MIN} characters</span>
      </label>
      <label>
        Confirm new password
        <input
          type="password"
          autoComplete="new-password"
          required
          maxLength={PASSWORD_MAX}
          value={confirm}
          aria-invalid={mismatch}
          aria-describedby={mismatch ? mismatchId : undefined}
          onChange={(e) => onConfirm(e.target.value)}
        />
        {mismatch && (
          <span id={mismatchId} className="error">
            The passwords do not match
          </span>
        )}
      </label>
    </>
  );
}
