import { useMemo, useState } from 'react';
import { act, useNow, useTopic } from '../../../../app/hooks.js';
import { useSettings } from '../../../../app/settings.js';
import { Button, Icon } from '../../ui/index.js';
import { TextSheet } from '../../ui/TextSheet.jsx';
import { Dial } from './Dial.jsx';
import { UpNext } from './UpNext.jsx';
import { DndCard } from './DndCard.jsx';
import { SessionsCard } from './SessionsCard.jsx';
import { NoteCard } from './NoteCard.jsx';
import { StartSheet } from './StartSheet.jsx';
import './focus.css';

function Controls({ session, onStart }) {
  const block = session?.block;
  if (!block) {
    return (
      <div className="fctl">
        <button className="play" aria-label="Start a focus session" onClick={onStart}>
          <Icon name="play" />
        </button>
      </div>
    );
  }
  return (
    <>
      <div className="fctl">
        <Button onClick={() => act('focus', 'extend', { minutes: 5 })}>+5 min</Button>
        <button className="play" aria-label={block.running ? 'Pause' : 'Start'} onClick={() => act('focus', 'playPause')}>
          <Icon name={block.running ? 'pause' : 'play'} />
        </button>
        <Button onClick={() => act('focus', 'skip')}>
          Skip
          <Icon name="next" size="s" />
        </Button>
      </div>
      <Button small variant="ghost" icon="stop" className="fend" onClick={() => act('focus', 'end')}>
        End session
      </Button>
    </>
  );
}

// Which sheet is open: { kind: 'start' | 'note' | 'task', task? }
function FocusSheet({ sheet, session, onClose }) {
  if (sheet.kind === 'start') return <StartSheet last={session?.plan} onClose={onClose} />;
  if (sheet.kind === 'note') {
    return <TextSheet title="Session note" label="Note" multiline initial={session.note} onSave={(text) => act('focus', 'note', { text })} onClose={onClose} />;
  }
  const { task } = sheet;
  return (
    <TextSheet
      title={task ? 'Edit task' : 'New task'}
      label="Task"
      initial={task?.text}
      placeholder="Push and open PR"
      onSave={(text) => (task ? act('focus', 'task.edit', { id: task.id, text }) : act('focus', 'task.add', { text }))}
      onDelete={task && (() => act('focus', 'task.delete', { id: task.id }))}
      onClose={onClose}
    />
  );
}

// A focus timer kept on the laptop, do not disturb, and the session's own note and tasks
export function Focus() {
  const focus = useTopic('focus');
  const planner = useTopic('planner');
  const sessions = useTopic('sessions');
  const limits = useTopic('limits');
  const settings = useSettings();
  const now = useNow();
  const receivedAt = useMemo(() => Date.now(), [focus]);
  const [sheet, setSheet] = useState(null);
  const session = focus?.session ?? null;
  const close = () => setSheet(null);

  return (
    <div className="in focus">
      <div className="fcol">
        <UpNext session={session} receivedAt={receivedAt} events={planner?.events ?? []} night={settings?.night} now={now} />
        <DndCard dnd={focus?.dnd} session={session} receivedAt={receivedAt} />
      </div>
      <div className="fmid rise d1">
        <Dial session={session} receivedAt={receivedAt} />
        <Controls session={session} onStart={() => setSheet({ kind: 'start' })} />
      </div>
      <div className="fcol">
        <SessionsCard sessions={sessions?.sessions} limits={limits} />
        <NoteCard
          session={session}
          onEditNote={() => setSheet({ kind: 'note' })}
          onAddTask={() => setSheet({ kind: 'task', task: null })}
          onEditTask={(task) => setSheet({ kind: 'task', task })}
        />
      </div>
      {sheet && <FocusSheet sheet={sheet} session={session} onClose={close} />}
    </div>
  );
}
