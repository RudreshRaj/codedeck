import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Field, Sheet } from '../../ui/Sheet.jsx';
import { Chips, Stepper } from '../../ui/Stepper.jsx';

const DEFAULT_PLAN = { deep: 50, short: 5, blocks: 4 };
const options = (values, unit = '') => values.map((value) => ({ value, label: `${value}${unit}` }));

// Starts a new focus session; the one before it, with its tasks and note, goes to history on the laptop
export function StartSheet({ last, onClose }) {
  const [goal, setGoal] = useState('');
  const [plan, setPlan] = useState(last ?? DEFAULT_PLAN);
  const set = (key) => (value) => setPlan((p) => ({ ...p, [key]: value }));
  const stepDeep = (n) => setPlan((p) => ({ ...p, deep: Math.max(5, Math.min(p.deep + n * 5, 180)) }));

  return (
    <Sheet title="New focus session" saveLabel="Start" onClose={onClose} onSave={() => act('focus', 'start', { goal, ...plan })}>
      <Field label="Working on">
        <input autoFocus value={goal} maxLength={80} placeholder="Refresh fix" onChange={(e) => setGoal(e.target.value)} />
      </Field>
      <div className="ffield">
        <span>Deep work block</span>
        <div className="start-row">
          <Stepper label="minutes" onStep={stepDeep}>
            <small className="len">{plan.deep} min</small>
          </Stepper>
          <Chips options={options([25, 50, 90])} value={plan.deep} onChange={set('deep')} />
        </div>
      </div>
      <div className="start-pair">
        <div className="ffield">
          <span>Break</span>
          <Chips options={options([5, 10, 15], ' min')} value={plan.short} onChange={set('short')} />
        </div>
        <div className="ffield">
          <span>Blocks</span>
          <Chips options={options([1, 2, 3, 4, 6])} value={plan.blocks} onChange={set('blocks')} />
        </div>
      </div>
    </Sheet>
  );
}
