import { useEffect, useState } from 'react';
import { useTopic } from '../../../../app/hooks.js';
import { usePageParams } from '../../../../app/navigation.js';
import { SessionList } from './SessionList.jsx';
import { Conversation } from './Conversation.jsx';
import './sessions.css';

// The session picked stays picked; otherwise the one that needs the user, else the latest live one
function choose(sessions, wanted) {
  return (
    sessions.find((s) => s.id === wanted) ??
    sessions.find((s) => s.live && s.status === 'approval') ??
    sessions.find((s) => s.live) ??
    sessions[0]
  );
}

export function Sessions() {
  const sessions = useTopic('sessions')?.sessions ?? [];
  const params = usePageParams();
  const [picked, setPicked] = useState(params.session ?? null);
  useEffect(() => {
    if (params.session) setPicked(params.session);
  }, [params]);
  const current = choose(sessions, picked);

  return (
    <div className="in sess-g">
      <SessionList sessions={sessions} current={current?.id} onPick={setPicked} />
      {current ? <Conversation key={current.id} session={current} /> : <div className="card conv empty sub">No sessions in the last week</div>}
    </div>
  );
}
