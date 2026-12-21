import { useState } from 'react';
import { Field, Sheet } from './Sheet.jsx';

// One piece of text to write or change: a list item, a note. onSave(text) and onDelete() return { ok, error }.
export function TextSheet({ title, label, initial = '', multiline, placeholder, onSave, onDelete, onClose }) {
  const [value, setValue] = useState(initial);
  const Input = multiline ? 'textarea' : 'input';
  return (
    <Sheet title={title} onClose={onClose} onSave={() => onSave(value)} onDelete={onDelete}>
      <Field label={label}>
        <Input autoFocus value={value} placeholder={placeholder} rows={multiline ? 6 : undefined} maxLength={multiline ? 2000 : 200} onChange={(e) => setValue(e.target.value)} />
      </Field>
    </Sheet>
  );
}
