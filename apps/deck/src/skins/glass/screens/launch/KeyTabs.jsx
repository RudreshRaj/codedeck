import { Icon } from '../../ui/index.js';
import { useHold } from './useHold.js';

function Tab({ page, on, onSelect, onEdit }) {
  const hold = useHold(onSelect, onEdit);
  return (
    <button className={on ? 'on' : ''} {...hold}>
      <Icon name={page.icon} size="s" />
      {page.title}
    </button>
  );
}

// The key pages along the top: tap to switch, hold to rename or remove, + for a new page
export function KeyTabs({ pages, current, folder, onSelect, onEdit, onAddPage }) {
  return (
    <div className="kt">
      <div className="seg">
        {pages.map((p) => (
          <Tab key={p.id} page={p} on={p.id === current} onSelect={() => onSelect(p.id)} onEdit={() => onEdit(p)} />
        ))}
        <button className="kt-add" aria-label="New page" onClick={onAddPage}>
          <Icon name="plus" size="s" />
        </button>
      </div>
      <div className="pg">
        {pages.map((p) => (
          <i key={p.id} className={p.id === current ? 'on' : ''} />
        ))}
        <span>{folder ? `${folder.label} · hold a key to edit` : 'Hold a key to edit'}</span>
      </div>
    </div>
  );
}
