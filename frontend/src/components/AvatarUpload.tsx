import { useState, type ChangeEvent } from 'react';
import { useUploadAvatar, type UserProfile } from '../api/auth';
import { FormError } from './FormError';

const MAX_BYTES = 1024 * 1024;
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'];

export function AvatarUpload({ user }: { user: UserProfile }) {
  const upload = useUploadAvatar();
  const [version, setVersion] = useState(0);
  const [fileError, setFileError] = useState<Error | null>(null);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setFileError(new Error('Choose a PNG, JPEG or WebP image'));
      return;
    }
    if (file.size > MAX_BYTES) {
      setFileError(new Error('The image must be 1 MB or smaller'));
      return;
    }
    setFileError(null);
    upload.mutate(file, { onSuccess: () => setVersion((v) => v + 1) });
  }

  return (
    <div className="avatar-block">
      {user.hasAvatar ? (
        <img className="avatar" src={`/api/users/me/avatar?v=${version}`} alt="Your profile photo" width={96} height={96} />
      ) : (
        <div className="avatar avatar-empty" aria-hidden="true">
          {user.name.charAt(0).toUpperCase()}
        </div>
      )}
      <div>
        <label className="file-label">
          {user.hasAvatar ? 'Change photo' : 'Upload photo'}
          <input type="file" accept={ACCEPTED.join(',')} onChange={onChange} disabled={upload.isPending} />
        </label>
        <p className="hint">PNG, JPEG or WebP, up to 1 MB</p>
        <FormError error={fileError ?? upload.error} />
      </div>
    </div>
  );
}
