import { useEffect } from 'react';

/** Sets the browser tab title of the current page ("Halls · Booking"); renders nothing. */
export function PageTitle({ title }: { title: string }) {
  useEffect(() => {
    document.title = `${title} · Booking`;
  }, [title]);
  return null;
}
