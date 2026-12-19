import { NavLink, Outlet } from 'react-router';

const SECTIONS = [
  ['centers', 'Centres'],
  ['halls', 'Halls'],
  ['trainers', 'Trainers'],
  ['sections', 'Sections'],
  ['slots', 'Slots'],
  ['plans', 'Passes'],
  ['promotions', 'Promotions'],
  ['customers', 'Customers'],
  ['bookings', 'Bookings'],
] as const;

export function AdminLayout() {
  return (
    <>
      <h1>Administration</h1>
      <nav className="subnav" aria-label="Administration">
        {SECTIONS.map(([path, label]) => (
          <NavLink key={path} to={`/admin/${path}`}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </>
  );
}
