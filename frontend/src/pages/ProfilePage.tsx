import { useCurrentUser } from '../api/auth';
import { AvatarUpload } from '../components/AvatarUpload';
import { ProfileForm } from '../components/ProfileForm';

export function ProfilePage() {
  const { data: user } = useCurrentUser();
  if (!user) return null;

  return (
    <section className="narrow">
      <h1>Profile</h1>
      <AvatarUpload user={user} />
      <ProfileForm key={user.id} user={user} />
    </section>
  );
}
