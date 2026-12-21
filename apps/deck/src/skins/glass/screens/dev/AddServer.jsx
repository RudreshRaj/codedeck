import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Button, Card, CardHead } from '../../ui/index.js';

// Scripts that usually start a server come first
const LIKELY = ['dev', 'start', 'serve', 'preview', 'web', 'storybook'];
const rank = (name) => {
  const i = LIKELY.findIndex((l) => name === l || name.startsWith(`${l}:`));
  return i === -1 ? LIKELY.length : i;
};

export function AddServer({ projects, onClose }) {
  const [path, setPath] = useState(null);
  const [script, setScript] = useState(null);
  const [port, setPort] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const project = projects.find((p) => p.path === path);
  const scripts = project ? [...project.scripts].sort((a, b) => rank(a) - rank(b)) : [];

  const pick = (p) => {
    setPath(p.path);
    setScript([...p.scripts].sort((a, b) => rank(a) - rank(b))[0]);
  };
  const add = async () => {
    setBusy(true);
    const res = await act('dev', 'add', { path, script, port: port || null });
    setBusy(false);
    if (res.ok) onClose();
    else setError(res.error);
  };

  return (
    <Card className="servers add rise">
      <CardHead icon="plus" label="Add a dev server">
        <Button small variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </CardHead>
      <div className="add-grid">
        <div className="rows scroll add-projects">
          {projects.map((p) => (
            <button key={p.path} className={`add-project ell ${p.path === path ? 'on' : ''}`} onClick={() => pick(p)}>
              {p.name}
            </button>
          ))}
        </div>
        <div className="add-side">
          {project ? (
            <>
              <div className="scroll add-scripts">
                {scripts.map((s) => (
                  <button key={s} className={`add-script ${s === script ? 'on' : ''}`} onClick={() => setScript(s)}>
                    {s}
                  </button>
                ))}
              </div>
              <div className="add-foot">
                <input className="add-port num" inputMode="numeric" placeholder="Port (optional)" value={port} onChange={(e) => setPort(e.target.value.replace(/\D/g, '').slice(0, 5))} />
                <Button variant="acc" small icon="play" disabled={busy || !script} onClick={add}>
                  Start
                </Button>
              </div>
              {error && <div className="dev-error">{error}</div>}
            </>
          ) : (
            <div className="empty dim">Pick a project, then the script that starts its server.</div>
          )}
        </div>
      </div>
    </Card>
  );
}
