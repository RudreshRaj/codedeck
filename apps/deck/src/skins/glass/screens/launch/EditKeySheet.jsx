import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Button } from '../../ui/index.js';
import { ActionFields, LookFields, keyPayload } from './KeyFields.jsx';
import { KeyFace } from './Key.jsx';
import { Row, Sheet } from './Sheet.jsx';

// Where else the key can go: other pages, folders on its page, or out of its folder
function destinations(k, pages, pageId, folder) {
  const page = pages.find((p) => p.id === pageId);
  const out = [];
  if (folder) out.push({ id: 'out', label: `Out of ${folder.label}`, page: pageId });
  if (k.type !== 'folder') {
    for (const f of page.keys.filter((x) => x.type === 'folder' && x.id !== folder?.id)) out.push({ id: f.id, label: f.label, icon: 'folder', page: pageId, folder: f.id });
  }
  for (const p of pages.filter((x) => x.id !== pageId)) out.push({ id: p.id, label: p.title, icon: p.icon, page: p.id });
  return out;
}

// Hold a key: rename it, give it another icon or colour, change what it does, move it or remove it
export function EditKeySheet({ k, images, pages, pageId, folder, editor, onClose }) {
  const [draft, setDraft] = useState({ ...k, ...k.custom, label: k.custom.label ?? '', port: k.port ? String(k.port) : undefined });
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const set = (changes) => setDraft((d) => ({ ...d, ...changes }));

  const send = async (action, args, close = true) => {
    const res = await act('launcher', action, { id: k.id, ...args });
    if (!res.ok) return setError(res.error);
    if (close) onClose();
  };
  const { type, ...changes } = keyPayload(draft);

  return (
    <Sheet
      title="Edit key"
      onClose={onClose}
      error={error}
      footer={
        <>
          <Button variant="bad" icon="x" onClick={() => (confirm ? send('remove') : setConfirm(true))}>
            {confirm ? `Remove ${k.type === 'folder' ? 'folder and its keys' : 'key'}` : 'Remove'}
          </Button>
          <span className="lk-grow" />
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="acc" icon="check" onClick={() => send('update', { changes })}>
            Save
          </Button>
        </>
      }
    >
      <div className="lk-preview">
        <span className="key lk-mini">
          <KeyFace k={k} images={images} />
        </span>
        <div>
          <b>{k.label}</b>
          <small>{k.type === 'command' ? 'Command from the launcher file' : k.sub}</small>
        </div>
      </div>
      <LookFields draft={draft} set={set} editor={editor} placeholder={k.label} />
      {type !== 'app' && <ActionFields draft={draft} set={set} editor={editor} />}
      <Row label="Move">
        <div className="lk-chips">
          <Button small icon="chevl" onClick={() => send('move', { by: -1 }, false)}>
            Earlier
          </Button>
          <Button small icon="chev" onClick={() => send('move', { by: 1 }, false)}>
            Later
          </Button>
          {destinations(k, pages, pageId, folder).map((d) => (
            <Button key={d.id} small icon={d.icon} onClick={() => send('move', { page: d.page, folder: d.folder })}>
              {d.id === 'out' ? d.label : `To ${d.label}`}
            </Button>
          ))}
        </div>
      </Row>
    </Sheet>
  );
}
