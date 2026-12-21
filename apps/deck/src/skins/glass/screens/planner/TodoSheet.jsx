import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Field, Sheet } from '../../ui/Sheet.jsx';
import { DatePicker } from '../../ui/DatePicker.jsx';
import { Chips } from '../../ui/Stepper.jsx';
import { addDays, dayTitle, parse, ymd } from '../../../../app/dates.js';

// Adds or edits a to-do item. todo is null for a new one.
export function TodoSheet({ todo, today, onClose }) {
  const [text, setText] = useState(todo?.text ?? '');
  const [due, setDue] = useState(todo?.due ?? null);
  const quick = [
    { value: null, label: 'No date' },
    { value: today, label: 'Today' },
    { value: ymd(addDays(parse(today), 1)), label: 'Tomorrow' },
  ];

  const save = () => act('planner', 'todo.save', { todo: { id: todo?.id, text, due } });
  const remove = todo && (() => act('planner', 'todo.delete', { id: todo.id }));

  return (
    <Sheet title={todo ? 'Edit item' : 'New item'} onClose={onClose} onSave={save} onDelete={remove}>
      <Field label="To do">
        <input autoFocus={!todo} value={text} maxLength={200} placeholder="Renew staging cert" onChange={(e) => setText(e.target.value)} />
      </Field>
      <div className="ffield">
        <span>
          Due <span className="hint">· {due ? dayTitle(due) : 'no date'}</span>
        </span>
        <Chips options={quick} value={due} onChange={setDue} />
      </div>
      <DatePicker value={due} today={today} onChange={setDue} />
    </Sheet>
  );
}
