import { useState } from 'react';
import { goTo, useCurrentPage } from '../../../../app/navigation.js';
import { PAGES, arrange } from '../../../../app/pages.js';
import { setPageLayout, useSettings } from '../../../../app/settings.js';
import { Button, Card, Icon } from '../../ui/index.js';

// Every page in its order. Tap opens it; in edit mode pages move left and right, or hide.
export function PagesCard() {
  const layout = useSettings()?.pages ?? [];
  const current = useCurrentPage();
  const [editing, setEditing] = useState(false);
  const shown = arrange(layout);
  const hidden = PAGES.filter((p) => !shown.includes(p));

  const save = (visible, hiddenIds) => setPageLayout([...visible.map((p) => ({ id: p.id })), ...hiddenIds.map((id) => ({ id, hidden: true }))]);
  const hiddenIds = hidden.map((p) => p.id);
  const move = (i, by) => {
    const next = [...shown];
    const [page] = next.splice(i, 1);
    next.splice(i + by, 0, page);
    save(next, hiddenIds);
  };
  const hide = (id) => save(shown.filter((p) => p.id !== id), [...hiddenIds, id]);
  const show = (id) => save([...shown, PAGES.find((p) => p.id === id)], hiddenIds.filter((h) => h !== id));

  return (
    <Card className="ovl rise">
      <div className="ovh">
        <h3>Pages</h3>
        <span className="sub">{editing ? 'Move pages or hide the ones you do not use' : 'Tap to open'}</span>
        <Button small variant={editing ? 'acc' : undefined} icon={editing ? 'check' : 'pencil'} className="ovh-r" onClick={() => setEditing(!editing)}>
          {editing ? 'Done' : 'Edit'}
        </Button>
      </div>
      <div className="pgs">
        {shown.map((p, i) => (
          <div key={p.id} className={`pt ${p.id === current ? 'cur' : ''} ${editing ? 'editing' : ''}`} onClick={() => !editing && goTo(p.id)}>
            <span className="no num">{i + 1}</span>
            <Icon name={p.icon} />
            <span className="n">{p.title}</span>
            {editing && (
              <div className="pt-edit">
                <button disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move left">
                  <Icon name="chevl" size="s" />
                </button>
                {p.id !== 'overview' && (
                  <button onClick={() => hide(p.id)} aria-label="Hide">
                    <Icon name="x" size="s" />
                  </button>
                )}
                <button disabled={i === shown.length - 1} onClick={() => move(i, 1)} aria-label="Move right">
                  <Icon name="chev" size="s" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {hidden.length > 0 && (
        <>
          <div className="ovh hid">
            <h3>Hidden</h3>
            <span className="sub">Tap to bring a page back</span>
          </div>
          <div className="pgs">
            {hidden.map((p) => (
              <button key={p.id} className="pt add" onClick={() => show(p.id)}>
                <span className="no">Add</span>
                <Icon name={p.icon} />
                <span className="n">{p.title}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
