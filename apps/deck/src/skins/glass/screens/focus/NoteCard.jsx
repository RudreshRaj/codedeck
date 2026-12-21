import { act } from '../../../../app/hooks.js';
import { Button, Card, CardHead } from '../../ui/index.js';

// The session's own note and small task list. Tick the box to mark a task done, tap its text to change it.
export function NoteCard({ session, onEditNote, onAddTask, onEditTask }) {
  if (!session) {
    return (
      <Card className="note rise d3">
        <CardHead icon="pencil" label="Note" />
        <p className="note-empty">A note and a few tasks for one focus session. They start fresh with each session.</p>
      </Card>
    );
  }
  return (
    <Card className="note rise d3">
      <CardHead icon="pencil" label="Note">
        {session.tasks.length > 0 && (
          <span className="num">
            {session.tasks.filter((t) => t.done).length} / {session.tasks.length}
          </span>
        )}
      </CardHead>
      <div className="note-body scroll">
        <button className={`note-p ${session.note ? '' : 'empty'}`} onClick={onEditNote}>
          {session.note || 'Tap to write a note for this session'}
        </button>
        <ul>
          {session.tasks.map((t) => (
            <li key={t.id} className={t.done ? 'd' : ''}>
              <button className="note-bx" aria-label={t.done ? 'Mark not done' : 'Mark done'} onClick={() => act('focus', 'task.edit', { id: t.id, done: !t.done })}>
                <i />
              </button>
              <button className="note-tt" onClick={() => onEditTask(t)}>
                {t.text}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="note-btns">
        <Button small icon="pencil" onClick={onEditNote}>
          Edit note
        </Button>
        <Button small icon="plus" onClick={onAddTask}>
          Add item
        </Button>
      </div>
    </Card>
  );
}
