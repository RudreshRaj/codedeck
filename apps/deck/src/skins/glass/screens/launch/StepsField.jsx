import { useState } from 'react';
import { useTopic } from '../../../../app/hooks.js';
import { Button, Icon } from '../../ui/index.js';
import { AppPicker } from './AppPicker.jsx';
import { ComboField, comboText } from './ComboField.jsx';
import { Choice, TextInput } from './Sheet.jsx';

const MAX_STEPS = 10;
const KINDS = [
  { id: 'app', label: 'Open app', icon: 'keys' },
  { id: 'url', label: 'Open link', icon: 'link' },
  { id: 'combo', label: 'Key combo', icon: 'kbd' },
  { id: 'control', label: 'Laptop control', icon: 'laptop' },
  { id: 'wait', label: 'Wait', icon: 'clock' },
];
const WAITS = [1, 2, 5].map((s) => ({ id: s, label: `${s} s` }));
const STATES = [
  { id: 'toggle', label: 'Toggle' },
  { id: 'on', label: 'On' },
  { id: 'off', label: 'Off' },
];

function useStepText(editor) {
  const apps = useTopic('launcher:apps')?.apps;
  const appName = (id) => apps?.find((a) => a.id === id)?.name ?? id;
  return (s) => {
    if (s.app) return `Open ${appName(s.app)}`;
    if (s.url) return `Open ${s.url.replace(/^https?:\/\//, '')}`;
    if (s.combo) return `Press ${comboText(s.combo)}`;
    if (s.control) {
      const label = editor.controls.find((c) => c.id === s.control)?.label ?? s.control;
      return s.on === undefined ? label : `${label}: ${s.on ? 'on' : 'off'}`;
    }
    return `Wait ${s.wait} s`;
  };
}

// The step being built: one kind's fields, then Add
function NewStep({ editor, onAdd }) {
  const [kind, setKind] = useState(null);
  const [step, setStep] = useState({});
  const pick = (k) => {
    setKind(k);
    setStep(k === 'wait' ? { wait: 1 } : {});
  };
  const ready = (kind === 'app' && step.app) || (kind === 'url' && step.url) || (kind === 'combo' && step.combo?.length) || (kind === 'control' && step.control) || kind === 'wait';
  const control = editor.controls.find((c) => c.id === step.control);

  return (
    <div className="lk-newstep">
      <Choice options={KINDS} value={kind} onChange={pick} />
      {kind === 'app' && <AppPicker value={step.app} onChange={(a) => setStep({ app: a.id })} />}
      {kind === 'url' && <TextInput value={step.url} onChange={(url) => setStep({ url })} placeholder="https://…" inputMode="url" />}
      {kind === 'combo' && <ComboField value={step.combo} editor={editor} onChange={(combo) => setStep({ combo })} />}
      {kind === 'control' && (
        <>
          <Choice options={editor.controls.map((c) => ({ id: c.id, label: c.label, icon: c.glyph }))} value={step.control} onChange={(id) => setStep({ control: id })} />
          {control?.settable && (
            <Choice
              options={STATES}
              value={step.on === undefined ? 'toggle' : step.on ? 'on' : 'off'}
              onChange={(v) => setStep({ control: step.control, ...(v === 'toggle' ? {} : { on: v === 'on' }) })}
            />
          )}
        </>
      )}
      {kind === 'wait' && <Choice options={WAITS} value={step.wait} onChange={(wait) => setStep({ wait })} />}
      {kind && (
        <Button small variant="acc" icon="plus" disabled={!ready} onClick={() => (onAdd(step), setKind(null))}>
          Add step
        </Button>
      )}
    </div>
  );
}

// A macro's steps, run in order on the laptop
export function StepsField({ value, onChange, editor }) {
  const steps = value ?? [];
  const text = useStepText(editor);
  const swap = (i, j) => {
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="lk-steps">
      {steps.map((s, i) => (
        <div key={i} className="lk-step">
          <span className="lk-n num">{i + 1}</span>
          <span className="ell">{text(s)}</span>
          <Button small variant="ghost" icon="up" aria-label="Earlier" disabled={i === 0} onClick={() => swap(i, i - 1)} />
          <Button small variant="ghost" icon="x" aria-label="Remove step" onClick={() => onChange(steps.filter((_, j) => j !== i))} />
        </div>
      ))}
      {!steps.length && (
        <div className="lk-hint">
          <Icon name="spark" size="s" /> Add the steps this key runs, in order
        </div>
      )}
      {steps.length < MAX_STEPS && <NewStep editor={editor} onAdd={(s) => onChange([...steps, s])} />}
    </div>
  );
}
