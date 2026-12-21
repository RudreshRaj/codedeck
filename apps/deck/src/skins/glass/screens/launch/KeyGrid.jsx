import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Key, PlainKey } from './Key.jsx';

// One page of keys (or one folder's), a way back out of a folder, and a key to add more while there is room
export function KeyGrid({ keys, images, folder, room, onOpenFolder, onBack, onEdit, onAdd, onError }) {
  const [busy, setBusy] = useState(null);

  const press = async (k) => {
    if (k.type === 'folder') return onOpenFolder(k.id);
    setBusy(k.id);
    const res = await act('launcher', 'press', { id: k.id });
    setBusy(null);
    if (!res.ok) onError(res.error);
  };

  return (
    <div className="keys">
      {folder && <PlainKey icon="chevl" label="Back" sub={folder.label} className="back" onPress={onBack} />}
      {keys.map((k, i) => (
        <div key={k.id} className={`kc rise d${Math.min(5, 1 + Math.floor(i / 6))}`}>
          <Key k={k} images={images} busy={busy === k.id} onPress={() => press(k)} onHold={() => onEdit(k)} />
        </div>
      ))}
      {room && <PlainKey icon="plus" label="Add key" className="add" onPress={onAdd} />}
    </div>
  );
}
