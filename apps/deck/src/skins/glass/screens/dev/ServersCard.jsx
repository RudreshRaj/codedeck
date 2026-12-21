import { useState } from 'react';
import { useNow } from '../../../../app/hooks.js';
import { Button, Card, CardHead, Pill } from '../../ui/index.js';
import { AddServer } from './AddServer.jsx';
import { ServerRow } from './ServerRow.jsx';

export function ServersCard({ servers, projects, selected, onSelect }) {
  const now = useNow().getTime();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);
  const running = servers.filter((s) => s.state === 'running').length;

  if (adding) return <AddServer projects={projects} onClose={() => setAdding(false)} />;
  return (
    <Card className="servers rise">
      <CardHead icon="server" label="Dev servers">
        <Pill tone={running ? 'ok' : ''}>{running} running</Pill>
        <Button small icon="plus" onClick={() => setAdding(true)}>
          Add
        </Button>
      </CardHead>
      <div className="rows scroll card-list">
        {servers.map((s) => (
          <ServerRow key={s.key} s={s} now={now} selected={s.key === selected} onSelect={() => onSelect(s.key)} onError={setError} />
        ))}
        {!servers.length && <div className="empty dim">No dev servers running. Add one to start it here.</div>}
      </div>
      {error && <div className="dev-error">{error}</div>}
    </Card>
  );
}
