import { act } from '../../../../app/hooks.js';
import { Button, Card, CardHead, Icon } from '../../ui/index.js';
import { dueLabel } from '../../../../app/dates.js';

// Open items first, soonest due first and undated last; then done items, latest first
function order(todos) {
  const open = todos.filter((t) => !t.done).sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.createdAt - b.createdAt);
  const done = todos.filter((t) => t.done).sort((a, b) => b.doneAt - a.doneAt);
  return [...open, ...done];
}

// The to-do list: tick the box to mark an item done, tap its text to edit it
export function Checklist({ todos, today, onEdit, onAdd }) {
  const done = todos.filter((t) => t.done).length;
  return (
    <Card className="ckl rise d2">
      <CardHead icon="check" label="Checklist">
        <span className="num">
          {done} / {todos.length}
        </span>
        {done > 0 && (
          <Button small variant="ghost" onClick={() => act('planner', 'todo.clearDone')}>
            Clear done
          </Button>
        )}
      </CardHead>
      <div className="ckl-list scroll">
        {order(todos).map((t) => (
          <div key={t.id} className={`cki ${t.done ? 'd' : ''}`}>
            <button className="bx" aria-label={t.done ? 'Mark not done' : 'Mark done'} onClick={() => act('planner', 'todo.done', { id: t.id, done: !t.done })}>
              <Icon name="check" />
            </button>
            <button className="ck-t" onClick={() => onEdit(t)}>
              <span className="ell">{t.text}</span>
              {t.due && <small className={!t.done && t.due < today ? 'late' : ''}>{dueLabel(t.due, today)}</small>}
            </button>
          </div>
        ))}
        {!todos.length && <p className="sub ckl-empty">Nothing to do. Add an item, or ask Claude to.</p>}
      </div>
      <Button className="ckl-add" icon="plus" onClick={onAdd}>
        Add item
      </Button>
    </Card>
  );
}
