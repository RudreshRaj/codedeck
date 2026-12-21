import { useState } from 'react';
import { useTopic } from '../../../../app/hooks.js';
import { Card, Spinner } from '../../ui/index.js';
import { GitCard } from './GitCard.jsx';
import { LogCard } from './LogCard.jsx';
import { PrCard } from './PrCard.jsx';
import { ServersCard } from './ServersCard.jsx';
import './dev.css';

export function Dev({ active }) {
  const dev = useTopic('dev');
  const [picked, setPicked] = useState(null);

  if (!dev?.ready) {
    return (
      <div className="in dev dev-loading">
        <Card>
          <Spinner />
        </Card>
      </div>
    );
  }
  // The log follows the server picked, or the first running one
  const servers = dev.servers;
  const selected = servers.find((s) => s.key === picked) ?? servers.find((s) => s.state === 'running') ?? servers[0];

  return (
    <div className="in dev">
      <ServersCard servers={servers} projects={dev.projects} selected={selected?.key} onSelect={setPicked} />
      <LogCard server={selected} active={active} />
      <GitCard git={dev.git} />
      <PrCard prs={dev.prs} />
    </div>
  );
}
