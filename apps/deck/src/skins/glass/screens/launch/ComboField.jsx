import { Button } from '../../ui/index.js';
import { TextInput } from './Sheet.jsx';

const F_KEYS = Array.from({ length: 12 }, (_, i) => `f${i + 1}`);
const title = (k) => (k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1));

export const comboText = (combo) => (combo ?? []).map(title).join(' + ');

// Modifiers and one key, pressed on the laptop's focused window. The laptop's editor info lists the names it takes.
export function ComboField({ value, onChange, editor }) {
  const combo = value ?? [];
  const mods = combo.filter((k) => editor.modifiers.includes(k));
  const key = combo.find((k) => !editor.modifiers.includes(k)) ?? '';
  const set = (nextMods, nextKey) => onChange([...editor.modifiers.filter((m) => nextMods.includes(m)), ...(nextKey ? [nextKey] : [])]);
  const toggle = (m) => set(mods.includes(m) ? mods.filter((x) => x !== m) : [...mods, m], key);

  return (
    <div className="lk-combo">
      <div className="lk-chips">
        {editor.modifiers.map((m) => (
          <Button key={m} small className={mods.includes(m) ? 'lk-on' : ''} onClick={() => toggle(m)}>
            {title(m)}
          </Button>
        ))}
        <TextInput
          className="field lk-in lk-key-in"
          value={key.length === 1 ? key.toUpperCase() : ''}
          maxLength={1}
          placeholder="Key"
          onChange={(v) => set(mods, /^[a-z0-9]$/i.test(v) ? v.toLowerCase() : '')}
        />
      </div>
      <div className="lk-chips lk-keys">
        {[...editor.namedKeys, ...F_KEYS].map((k) => (
          <Button key={k} small className={k === key ? 'lk-on' : ''} onClick={() => set(mods, k)}>
            {title(k)}
          </Button>
        ))}
      </div>
      <div className="lk-hint">{key ? comboText(combo) : 'Pick a key'} · goes to the focused window on the laptop</div>
    </div>
  );
}
