import { useState } from 'react';
import { Link } from 'react-router';
import {
  NOTIFICATION_PAGE_SIZE,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  type AppNotification,
} from '../api/notifications';
import { FormError } from '../components/FormError';
import { Loaded } from '../components/Loaded';
import { Pager } from '../components/Pager';
import { formatDateTime } from '../lib/format';

export function NotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const query = useNotifications(page * NOTIFICATION_PAGE_SIZE, unreadOnly);
  const markAll = useMarkAllRead();
  const hasUnread = (query.data ?? []).some((n) => n.readAt === null);

  function changeFilter(value: boolean) {
    setUnreadOnly(value);
    setPage(0);
  }

  return (
    <section>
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
        {(list) =>
          list.length === 0 ? (
            <>
              <p className="muted">
                {page
                  ? 'No more notifications.'
                  : unreadOnly
                    ? 'Nothing unread.'
                    : 'No notifications yet. Booking confirmations, reminders, bonus points and offers appear here.'}
              </p>
              <Pager page={page} count={0} pageSize={NOTIFICATION_PAGE_SIZE} onPage={setPage} />
            </>
          ) : (
            <>
              <ul className="rows">
                {list.map((notification) => (
                  <NotificationRow key={notification.id} notification={notification} />
                ))}
              </ul>
              <Pager page={page} count={list.length} pageSize={NOTIFICATION_PAGE_SIZE} onPage={setPage} />
            </>
          )
        }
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
    <Link to={notification.link} onClick={open}>
      {notification.title}
    </Link>
  ) : (
    notification.title
  );

  return (
    <li className={unread ? 'row row-block unread' : 'row row-block'}>
      <div className="row-main">
        <div>
          <strong>{title}</strong>
          {unread && <span className="unread-mark"> · Unread</span>}
          <div className={unread ? undefined : 'muted'}>{notification.message}</div>
          <div className="muted">{formatDateTime(notification.createdAt)}</div>
        </div>
        {unread && (
          <button type="button" className="secondary" disabled={markRead.isPending} onClick={() => markRead.mutate(notification.id)}>
            Mark as read
          </button>
        )}
      </div>
      <FormError error={markRead.error} />
    </li>
  );
}
