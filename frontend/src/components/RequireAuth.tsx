import { Navigate, Outlet, useLocation } from 'react-router';
import { useCurrentUser } from '../api/auth';
import { currentSignInNotice } from '../api/session';

export function RequireAuth() {
  const { isPending, isError, data: user } = useCurrentUser();
  const location = useLocation();

  if (isPending) return <p role="status">Loading...</p>;
  if (isError) return <p className="error">Could not load your account. Try again later.</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname, notice: currentSignInNotice() }} />;
  return <Outlet />;
}
