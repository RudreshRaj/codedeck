import { useEffect, useState } from 'react';
import { useTopic } from '../../../../app/hooks.js';
import { AddKeySheet } from './AddKeySheet.jsx';
import { ControlsCard } from './ControlsCard.jsx';
import { EditKeySheet } from './EditKeySheet.jsx';
import { KeyGrid } from './KeyGrid.jsx';
import { KeyTabs } from './KeyTabs.jsx';
import { PageSheet } from './PageSheet.jsx';
import { WindowsCard } from './WindowsCard.jsx';
import './launch.css';
import './launch-sheet.css';

const PAGE_KEY = 'codedeck.launch.page';

// A note that something did not work on the laptop, gone after a few seconds
function useNote() {
  const [note, setNote] = useState(null);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 4000);
    return () => clearTimeout(t);
  }, [note]);
  return [note, setNote];
}

// Stream Deck–style keys for the laptop, its controls and its open windows
export function Launch() {
  const data = useTopic('launcher');
  const [pageId, setPageId] = useState(() => localStorage.getItem(PAGE_KEY));
  const [folderId, setFolderId] = useState(null);
  const [sheet, setSheet] = useState(null); // { kind: 'add' | 'edit' | 'page', id? }
  const [note, setNote] = useNote();

  if (!data) return <div className="in launch" />;

  const page = data.pages.find((p) => p.id === pageId) ?? data.pages[0];
  const folder = page.keys.find((k) => k.id === folderId && k.type === 'folder') ?? null;
  const keys = folder ? folder.keys : page.keys;
  const room = keys.length < (folder ? data.editor.maxFolderKeys : data.editor.maxKeys);
  const editing = sheet?.kind === 'edit' && keys.find((k) => k.id === sheet.id);
  const pageEditing = sheet?.kind === 'page' && data.pages.find((p) => p.id === sheet.id);
  const close = () => setSheet(null);

  const selectPage = (id) => {
    setPageId(id);
    setFolderId(null);
    localStorage.setItem(PAGE_KEY, id);
  };

  return (
    <div className="in launch">
      <div className="lk-main">
        <KeyTabs
          pages={data.pages}
          current={page.id}
          folder={folder}
          onSelect={selectPage}
          onEdit={(p) => setSheet({ kind: 'page', id: p.id })}
          onAddPage={() => setSheet({ kind: 'page' })}
        />
        <KeyGrid
          keys={keys}
          images={data.images}
          folder={folder}
          room={room}
          onOpenFolder={setFolderId}
          onBack={() => setFolderId(null)}
          onEdit={(k) => setSheet({ kind: 'edit', id: k.id })}
          onAdd={() => setSheet({ kind: 'add' })}
          onError={setNote}
        />
        {note && <div className="lk-note">{note}</div>}
      </div>
      <div className="lside">
        <ControlsCard controls={data.controls} output={data.output} onError={setNote} />
        <WindowsCard onError={setNote} />
      </div>

      {sheet?.kind === 'add' && <AddKeySheet page={page.id} folder={folder} editor={data.editor} onClose={close} />}
      {editing && <EditKeySheet k={editing} images={data.images} pages={data.pages} pageId={page.id} folder={folder} editor={data.editor} onClose={close} />}
      {sheet?.kind === 'page' && (pageEditing || !sheet.id) && (
        <PageSheet
          key={sheet.id ?? 'new'}
          page={pageEditing || undefined}
          editor={data.editor}
          lastPage={data.pages.length === 1}
          onClose={close}
          onRemoved={() => selectPage(data.pages.find((p) => p.id !== sheet.id).id)}
        />
      )}
    </div>
  );
}
