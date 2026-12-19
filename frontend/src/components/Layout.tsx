import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useCurrentUser, useLogout } from '../api/auth';
import { useUnreadCount } from '../api/notifications';

export function Layout() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const unread = useUnreadCount(Boolean(user)).data ?? 0;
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
            <NavLink to="/" end>
              Sections
            </NavLink>
            <NavLink to="/halls">Halls</NavLink>
            <NavLink to="/trainers">Trainers</NavLink>
            <NavLink to="/centers">Centres</NavLink>
            {user && <NavLink to="/bookings">My bookings</NavLink>}
            {user && <NavLink to="/passes">Passes</NavLink>}
            {user && <NavLink to="/loyalty">Loyalty</NavLink>}
            {user && <NavLink to="/offers">Offers</NavLink>}
            {user && (
              <NavLink to="/notifications">
                Notifications
                {unread > 0 && (
                  <span className="count" aria-label={`${unread} unread`}>
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </NavLink>
            )}
            {user?.role === 'ADMIN' && <NavLink to="/admin">Admin</NavLink>}
          </div>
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
