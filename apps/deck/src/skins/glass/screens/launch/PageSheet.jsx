import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Button, Icon } from '../../ui/index.js';
import { Row, Sheet, TextInput } from './Sheet.jsx';

// A page of keys: a new one, or hold a tab to rename, reorder or remove it. `page` is undefined for a new page.
export function PageSheet({ page, editor, lastPage, onClose, onRemoved }) {
  const [title, setTitle] = useState(page?.title ?? '');
  const [icon, setIcon] = useState(page?.icon ?? 'keys');
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);

  const send = async (action, args = {}, close = true) => {
    const res = await act('launcher', action, { page: page?.id, ...args });
    if (!res.ok) return setError(res.error);
    if (action === 'removePage') onRemoved();
    if (close) onClose();
  };

  return (
    <Sheet
      title={page ? `Page “${page.title}”` : 'New page'}
      onClose={onClose}
      error={error}
      footer={
        <>
          {page && !lastPage && (
            <Button variant="bad" icon="x" onClick={() => (confirm ? send('removePage') : setConfirm(true))}>
              {confirm ? `Remove page and its ${page.keys.length} keys` : 'Remove'}
            </Button>
          )}
          <span className="lk-grow" />
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="acc" icon="check" disabled={!title.trim()} onClick={() => send(page ? 'renamePage' : 'addPage', { title, icon })}>
            {page ? 'Save' : 'Add page'}
          </Button>
        </>
      }
    >
      <Row label="Name">
        <TextInput value={title} onChange={setTitle} placeholder="Stream" maxLength={16} />
      </Row>
      <Row label="Icon">
        <div className="lk-glyphs">
          {editor.glyphs.map((g) => (
            <button key={g} className={`lk-glyph ${icon === g ? 'lk-on' : ''}`} aria-label={g} onClick={() => setIcon(g)}>
              <Icon name={g} />
            </button>
          ))}
        </div>
      </Row>
      {page && (
        <Row label="Order">
          <div className="lk-chips">
            <Button small icon="chevl" onClick={() => send('movePage', { by: -1 }, false)}>
              Earlier
            </Button>
            <Button small icon="chev" onClick={() => send('movePage', { by: 1 }, false)}>
              Later
            </Button>
          </div>
        </Row>
      )}
    </Sheet>
  );
}
