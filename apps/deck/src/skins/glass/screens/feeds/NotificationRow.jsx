import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { ago } from '../../../../app/time.js';
import { Button, Tile } from '../../ui/index.js';

// One notification: open the app's window on the laptop, or dismiss it here
export function NotificationRow({ n, icon, leaving, onDismiss, now }) {
  const [problem, setProblem] = useState(null);

  const open = async () => {
    const res = await act('notifications', 'open', { id: n.id });
    if (res.ok) return;
    setProblem(res.error);
    setTimeout(() => setProblem(null), 3500);
  };

  return (
    <div className={`nt ${n.read ? '' : 'new'} ${leaving ? 'gone' : ''}`}>
      {icon ? <img className="nt-ico" src={icon} alt="" /> : <Tile icon={n.urgent ? 'alert' : 'bell'} tone={n.urgent ? 'bad' : ''} />}
      <div className="ell">
        <div className="h">
          <b className="ell">{n.app ?? 'Notification'}</b>
          <span className="num">{ago(n.at, now)}</span>
          {!n.read && <i className="nt-dot" aria-label="New" />}
        </div>
        <div className="t ell">{n.summary || n.body}</div>
        {problem ? <div className="x ell nt-problem">{problem}</div> : n.summary && n.body && <div className="x ell">{n.body}</div>}
      </div>
      <div className="b">
        <Button small icon="ext" onClick={open}>
          Open
        </Button>
        <Button small icon="x" aria-label="Dismiss" onClick={onDismiss} />
      </div>
    </div>
  );
}
