import { Link, Outlet } from 'react-router';

export function Layout() {
  return (
    <>
      <header className="topbar">
        <nav className="container topbar-inner" aria-label="Main">
          <Link to="/" className="brand">
            Booking
          </Link>
        </nav>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
