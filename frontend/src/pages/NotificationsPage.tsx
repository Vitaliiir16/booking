import { useState } from 'react';
import { Link } from 'react-router';
import { LIST_PAGE_SIZE } from '../api/client';
import { useMarkAllRead, useMarkRead, useNotifications, type AppNotification } from '../api/notifications';
import { FormError } from '../components/FormError';
import { Loaded } from '../components/Loaded';
import { PagedRows } from '../components/PagedRows';
import { Status } from '../components/Status';
import { formatDateTime } from '../lib/format';
import { PageTitle } from '../components/PageTitle';

export function NotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const query = useNotifications(page * LIST_PAGE_SIZE, unreadOnly);
  const markAll = useMarkAllRead();
  const hasUnread = (query.data ?? []).some((n) => n.readAt === null);

  function changeFilter(value: boolean) {
    setUnreadOnly(value);
    setPage(0);
  }

  return (
    <section>
      <PageTitle title="Notifications" />
      <h1>Notifications</h1>
      <div className="toolbar">
        <label className="check">
          <input type="checkbox" checked={unreadOnly} onChange={(e) => changeFilter(e.target.checked)} />
          Unread only
        </label>
        <button type="button" className="secondary" disabled={markAll.isPending || !hasUnread} onClick={() => markAll.mutate()}>
          Mark all as read
        </button>
      </div>
      <FormError error={markAll.error} />
      <Loaded query={query}>
        {(list) => (
          <PagedRows
            items={list}
            page={page}
            onPage={setPage}
            empty={
              unreadOnly ? (
                <p>Nothing unread.</p>
              ) : (
                <>
                  <p>No notifications yet.</p>
                  <p>Booking confirmations, reminders, bonus points and offers appear here.</p>
                </>
              )
            }
            row={(notification) => <NotificationRow notification={notification} />}
          />
        )}
      </Loaded>
    </section>
  );
}

function NotificationRow({ notification }: { notification: AppNotification }) {
  const markRead = useMarkRead();
  const unread = notification.readAt === null;
  // Opening what the message is about also reads it.
  const open = () => {
    if (unread && !markRead.isPending) markRead.mutate(notification.id);
  };
  const title = notification.link ? (
    <Link to={notification.link} onClick={open} className="row-title">
      {notification.title}
    </Link>
  ) : (
    <span className="row-title">{notification.title}</span>
  );

  return (
    <li className={unread ? 'row row-block unread' : 'row row-block'}>
      <div className="row-main">
        <div>
          {title}
          {unread && (
            <>
              {' '}
              <Status tone="accent">Unread</Status>
            </>
          )}
          <div className={unread ? undefined : 'muted'}>{notification.message}</div>
          <div className="muted">{formatDateTime(notification.createdAt)}</div>
        </div>
        {unread && (
          <button
            type="button"
            className="secondary compact"
            aria-label={`Mark as read: ${notification.title}, ${formatDateTime(notification.createdAt)}`}
            disabled={markRead.isPending}
            onClick={() => markRead.mutate(notification.id)}
          >
            Mark as read
          </button>
        )}
      </div>
      <FormError error={markRead.error} />
    </li>
  );
}
