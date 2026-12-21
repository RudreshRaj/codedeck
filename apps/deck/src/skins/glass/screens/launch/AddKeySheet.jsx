import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Button } from '../../ui/index.js';
import { ActionFields, LookFields, keyPayload } from './KeyFields.jsx';
import { Choice, Sheet } from './Sheet.jsx';

const KINDS = [
  { id: 'app', label: 'App', icon: 'keys' },
  { id: 'url', label: 'Link', icon: 'link' },
  { id: 'dev', label: 'Dev server', icon: 'server' },
  { id: 'combo', label: 'Key combo', icon: 'kbd' },
  { id: 'control', label: 'Laptop control', icon: 'laptop' },
  { id: 'macro', label: 'Macro', icon: 'spark' },
  { id: 'folder', label: 'Folder', icon: 'folder' },
];

const ready = (d) =>
  ({ app: d.app, url: d.url, dev: d.port, combo: d.combo?.length > 0, control: d.control, macro: d.steps?.length > 0, folder: true })[d.type];

// A new key on the page (or folder) in view
export function AddKeySheet({ page, folder, editor, onClose }) {
  const [draft, setDraft] = useState({ type: 'app' });
  const [error, setError] = useState(null);
  const set = (changes) => setDraft((d) => ({ ...d, ...changes }));
  const kinds = folder ? KINDS.filter((k) => k.id !== 'folder') : KINDS;

  const save = async () => {
    const res = await act('launcher', 'add', { page, folder: folder?.id, key: keyPayload(draft) });
    if (res.ok) onClose();
    else setError(res.error);
  };

  return (
    <Sheet
      title={folder ? `Add a key to ${folder.label}` : 'Add a key'}
      onClose={onClose}
      error={error}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="acc" icon="plus" disabled={!ready(draft)} onClick={save}>
            Add key
          </Button>
        </>
      }
    >
      <Choice options={kinds} value={draft.type} onChange={(type) => setDraft({ type })} />
      <ActionFields draft={draft} set={set} editor={editor} />
      <LookFields draft={draft} set={set} editor={editor} placeholder={draft.type === 'folder' ? 'Projects' : 'Its own name'} />
    </Sheet>
  );
}
