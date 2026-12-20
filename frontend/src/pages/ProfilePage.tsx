import { useCurrentUser } from '../api/auth';
import { AccountSecurity } from '../components/AccountSecurity';
import { AvatarUpload } from '../components/AvatarUpload';
import { ProfileForm } from '../components/ProfileForm';
import { PageTitle } from '../components/PageTitle';

export function ProfilePage() {
  const { data: user } = useCurrentUser();
  if (!user) return null;

  return (
    <section className="narrow">
      <PageTitle title="Profile" />
      <h1>Profile</h1>
      <AvatarUpload user={user} />
      <ProfileForm key={user.id} user={user} />
      <AccountSecurity key={user.id} />
    </section>
  );
}
