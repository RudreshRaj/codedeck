import { useEffect, useRef, useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Button, Card, CardHead, Icon } from '../../ui/index.js';
import { NotificationRow } from './NotificationRow.jsx';

const SLIDE_MS = 420;

// Notifications from the laptop, newest first. New ones stay marked while the page is open and count as read
// once the page is left.
export function Notifications({ data, active, now }) {
  const [leaving, setLeaving] = useState(() => new Set());
  const items = data?.items ?? [];
  const unread = items.filter((n) => !n.read).length;
  const unreadRef = useRef(unread);
  unreadRef.current = unread;

  useEffect(() => {
    if (!active) return;
    return () => unreadRef.current && act('notifications', 'read');
  }, [active]);

  const slideOut = (ids, then) => {
    setLeaving((s) => new Set([...s, ...ids]));
    setTimeout(async () => {
      await then();
      setLeaving((s) => new Set([...s].filter((id) => !ids.includes(id))));
    }, SLIDE_MS);
  };

  return (
    <Card className="nots rise">
      <CardHead icon="laptop" label="From laptop">
        {unread > 0 && <span className="num">{unread} new</span>}
        {items.length > 0 && (
          <Button small onClick={() => slideOut(items.map((n) => n.id), () => act('notifications', 'clear'))}>
            Clear all
          </Button>
        )}
      </CardHead>
      {items.length ? (
        <div className="scroll nt-list">
          {items.map((n) => (
            <NotificationRow
              key={n.id}
              n={n}
              icon={data.icons[n.icon]}
              now={now}
              leaving={leaving.has(n.id)}
              onDismiss={() => slideOut([n.id], () => act('notifications', 'dismiss', { id: n.id }))}
            />
          ))}
        </div>
      ) : (
        <div className="nt-none">
          <Icon name="bell" size="l" />
          <b>No notifications</b>
          <span>What pops up on the laptop shows up here, even while the deck is off.</span>
        </div>
      )}
    </Card>
  );
}
