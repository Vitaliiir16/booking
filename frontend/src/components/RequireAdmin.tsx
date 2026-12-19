import { Outlet } from 'react-router';
import { useCurrentUser } from '../api/auth';

/** Sits inside RequireAuth. The server enforces the role; this only avoids dead screens. */
export function RequireAdmin() {
  const { data: user } = useCurrentUser();
  if (user?.role !== 'ADMIN')
    return (
      <p role="alert" className="error">
        This area is for administrators only.
      </p>
    );
  return <Outlet />;
}
