import { useNow, useTopic } from '../../../../app/hooks.js';
import { Notifications } from './Notifications.jsx';
import { Rules } from './Rules.jsx';
import { Webhooks } from './Webhooks.jsx';
import './feeds.css';

// Laptop notifications on the left; values pushed by scripts and the event rules on the right
export function Feeds({ active }) {
  const notifications = useTopic('notifications');
  const feeds = useTopic('feeds');
  const now = useNow();

  return (
    <div className="in feeds">
      <Notifications data={notifications?.ready ? notifications : null} active={active} now={now} />
      <Webhooks items={feeds?.items ?? []} now={now} />
      <Rules />
    </div>
  );
}
