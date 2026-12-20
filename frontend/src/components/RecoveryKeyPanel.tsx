import { useRef, useState, type ReactNode } from 'react';

type CopyState = 'idle' | 'copied' | 'failed';

/**
 * Shows a recovery key once. The key lives only in the props of this screen: it is not stored in
 * the browser and cannot be shown again, so the warning and the Continue button come with it.
 */
export function RecoveryKeyPanel({
  recoveryKey,
  title,
  standalone = false,
  intro,
  continueLabel = 'Continue',
  onContinue,
}: {
  recoveryKey: string;
  title: string;
  /** The panel is the whole page (register, reset): its title is the page's h1. */
  standalone?: boolean;
  intro?: ReactNode;
  continueLabel?: string;
  onContinue: () => void;
}) {
  const [copy, setCopy] = useState<CopyState>('idle');
  const Title = standalone ? 'h1' : 'h3';
  const keyElement = useRef<HTMLElement>(null);

  async function copyKey() {
    try {
      // The Clipboard API exists only on secure origins (https or localhost).
      if (!navigator.clipboard) throw new Error('No clipboard');
      await navigator.clipboard.writeText(recoveryKey);
      setCopy('copied');
    } catch {
      setCopy('failed');
      // Leave the key selected, so the person can copy it by hand.
      const range = document.createRange();
      if (keyElement.current) {
        range.selectNodeContents(keyElement.current);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
    }
  }

  return (
    <section className="narrow recovery-panel" aria-labelledby="recovery-key-title">
      <Title id="recovery-key-title">{title}</Title>
      {intro && <p>{intro}</p>}
      <p className="recovery-key-label" id="recovery-key-label">
        Your recovery key
      </p>
      <code ref={keyElement} className="recovery-key" aria-labelledby="recovery-key-label">
        {recoveryKey}
      </code>
      <div className="actions">
        <button type="button" className="secondary" onClick={() => void copyKey()}>
          Copy key
        </button>
        <span role="status" className="hint">
          {copy === 'copied' && 'Copied'}
          {copy === 'failed' && 'Could not copy. Select the key and copy it.'}
        </span>
      </div>
      <ul className="recovery-notes">
        <li>This key is shown only once. Store it somewhere safe.</li>
        <li>Anyone who has your email and this key can set a new password for your account.</li>
        <li>It is not two-factor authentication: it only lets you recover your password.</li>
      </ul>
      <button type="button" onClick={onContinue}>
        {continueLabel}
      </button>
    </section>
  );
}
