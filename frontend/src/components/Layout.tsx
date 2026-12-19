import { Link, Outlet, useNavigate } from 'react-router';
import { useCurrentUser, useLogout } from '../api/auth';

export function Layout() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const navigate = useNavigate();

  function signOut() {
    logout.mutate(undefined, { onSettled: () => void navigate('/') });
  }

  return (
    <>
      <header className="topbar">
        <nav className="container topbar-inner" aria-label="Main">
          <Link to="/" className="brand">
            Booking
          </Link>
          <div className="nav-links">
            {user ? (
              <>
                <Link to="/profile">{user.name}</Link>
                <button type="button" className="link-button" onClick={signOut}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Sign in</Link>
                <Link to="/register">Register</Link>
              </>
            )}
          </div>
        </nav>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
