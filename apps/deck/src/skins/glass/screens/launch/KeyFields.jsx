import { Icon } from '../../ui/index.js';
import { AppPicker } from './AppPicker.jsx';
import { ComboField } from './ComboField.jsx';
import { toneVar } from './Key.jsx';
import { Choice, Row, TextInput } from './Sheet.jsx';
import { StepsField } from './StepsField.jsx';

// What a key does, by kind. `draft` is the key being built; `set(changes)` merges into it.
export function ActionFields({ draft, set, editor }) {
  switch (draft.type) {
    case 'app':
      return (
        <Row label="App">
          <AppPicker value={draft.app} onChange={(a) => set({ app: a.id })} />
        </Row>
      );
    case 'url':
      return (
        <Row label="Link">
          <TextInput value={draft.url} onChange={(url) => set({ url })} placeholder="https://…" inputMode="url" />
        </Row>
      );
    case 'dev':
      return (
        <Row label="Port">
          <TextInput value={draft.port} onChange={(port) => set({ port: port.replace(/\D/g, '') })} placeholder="3000" inputMode="numeric" />
          <div className="lk-hint">Opens http://localhost:{draft.port || 'PORT'} on the laptop; the dot shows when it is up</div>
        </Row>
      );
    case 'combo':
      return (
        <Row label="Keys">
          <ComboField value={draft.combo} editor={editor} onChange={(combo) => set({ combo })} />
        </Row>
      );
    case 'control':
      return (
        <Row label="Control">
          <Choice options={editor.controls.map((c) => ({ id: c.id, label: c.label, icon: c.glyph }))} value={draft.control} onChange={(control) => set({ control })} />
        </Row>
      );
    case 'macro':
      return (
        <Row label="Steps">
          <StepsField value={draft.steps} editor={editor} onChange={(steps) => set({ steps })} />
        </Row>
      );
    default:
      return null;
  }
}

// Name, icon and colour; empty means the key's own (the app's name and icon, the link's site...)
export function LookFields({ draft, set, editor, placeholder }) {
  return (
    <>
      <Row label="Name">
        <TextInput value={draft.label} onChange={(label) => set({ label })} placeholder={placeholder} maxLength={24} />
      </Row>
      {draft.type !== 'folder' && draft.type !== 'combo' && (
        <Row label="Icon">
          <div className="lk-glyphs">
            <button className={`lk-glyph lk-own ${!draft.icon ? 'lk-on' : ''}`} onClick={() => set({ icon: null })}>
              Own
            </button>
            {editor.glyphs.map((g) => (
              <button key={g} className={`lk-glyph ${draft.icon === g ? 'lk-on' : ''}`} aria-label={g} onClick={() => set({ icon: g })}>
                <Icon name={g} />
              </button>
            ))}
          </div>
        </Row>
      )}
      {draft.type !== 'folder' && draft.type !== 'combo' && (
        <Row label="Colour">
          <div className="lk-tones">
            {editor.tones.map((t) => (
              <button key={t} aria-label={t} className={`lk-tone ${draft.tone === t ? 'lk-on' : ''}`} style={{ background: toneVar(t) }} onClick={() => set({ tone: draft.tone === t ? null : t })} />
            ))}
          </div>
        </Row>
      )}
    </>
  );
}

// The key as the laptop takes it: only the fields its kind uses
export function keyPayload(draft) {
  const look = { type: draft.type, label: draft.label?.trim() ?? '', icon: draft.icon ?? null, tone: draft.tone ?? null };
  const fields = { app: ['app'], url: ['url'], dev: ['port'], combo: ['combo'], control: ['control'], macro: ['steps'], folder: [] }[draft.type] ?? [];
  return { ...look, ...Object.fromEntries(fields.map((f) => [f, draft[f]])) };
}
