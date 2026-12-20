import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useCurrentUser, useLogout } from '../api/auth';
import { useUnreadCount } from '../api/notifications';

export function Layout() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const unread = useUnreadCount(Boolean(user)).data ?? 0;
  const navigate = useNavigate();
  // Only used below 70rem, where the links collapse behind the Menu button.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const shownPath = useRef(pathname);

  // A route change keeps the focus on the link that was used, which may be gone (the collapsed
  // menu) or far from the new content. Move it to the content and start at the top, like a page load.
  // Only the path counts: filters and page numbers in the address are the page's own business.
  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  // Signed out only when the server confirmed it: a failed request leaves the session alive, so
  // the page says so and offers another try instead of pretending.
  function signOut() {
    logout.mutate(undefined, { onSuccess: () => void navigate('/') });
  }

  // Following a link or pressing Escape closes the menu. The menu collapses with display: none, so a
  // focus left inside it would be lost: it goes back to the button (a route change then moves it on to
  // the content). The button is hidden on wide screens, where focus() does nothing and the link keeps it.
  function closeOnLink(event: MouseEvent<HTMLElement>) {
    if (!(event.target as HTMLElement).closest('a, button')) return;
    setMenuOpen(false);
    menuButton.current?.focus();
  }
  function closeOnEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || !menuOpen) return;
    setMenuOpen(false);
    if ((event.target as HTMLElement).closest('#site-nav')) menuButton.current?.focus();
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar" onKeyDown={closeOnEscape}>
        <div className="container topbar-inner">
          <Link to="/" className="brand">
            Booking
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="secondary compact menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
          <nav id="site-nav" className="site-nav" aria-label="Main" data-open={menuOpen} onClick={closeOnLink}>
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
                    <span className="count">
                      {unread > 99 ? '99+' : unread}
                      <span className="sr-only"> unread</span>
                    </span>
                  )}
                </NavLink>
              )}
              {user?.role === 'ADMIN' && <NavLink to="/admin">Admin</NavLink>}
            </div>
            <div className="nav-links nav-account">
              {user ? (
                <>
                  <NavLink to="/profile" className="nav-name">
                    {user.name}
                  </NavLink>
                  <button type="button" className="link-button" onClick={signOut}>
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login">Sign in</NavLink>
                  <NavLink to="/register">Register</NavLink>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>
      {logout.isError && (
        <div className="container">
          <p role="alert" className="error banner">
            You are still signed in: {logout.error.message}.{' '}
            <button type="button" className="link-button" onClick={signOut} disabled={logout.isPending}>
              Try again
            </button>
          </p>
        </div>
      )}
      <main id="main" ref={main} className="container" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
