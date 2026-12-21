import { useState } from 'react';
import { Button, Composer } from '../../ui/index.js';
import { RequestTop } from './RequestTop.jsx';

// Claude's multiple-choice questions. Each needs an option or typed words; typed words win over a picked option.
export function QuestionRequest({ request: r, decide }) {
  const [picked, setPicked] = useState({}); // question -> [labels]
  const [typed, setTyped] = useState({}); // question -> text
  const questions = r.questions;

  const answerFor = (q) => typed[q.question]?.trim() || (picked[q.question] ?? []).join(', ');
  const ready = questions.every((q) => answerFor(q));
  const submit = () => decide({ answers: Object.fromEntries(questions.map((q) => [q.question, answerFor(q)])) });

  const pick = (q, label) => {
    const current = picked[q.question] ?? [];
    const next = q.multiSelect ? (current.includes(label) ? current.filter((l) => l !== label) : [...current, label]) : [label];
    setPicked({ ...picked, [q.question]: next });
    setTyped({ ...typed, [q.question]: '' });
  };

  const single = questions.length === 1;

  return (
    <div className="rq">
      <RequestTop request={r} label="Question" tone="acc" />
      <div className="qs">
        {questions.map((q) => (
          <div key={q.question} className="q">
            <h3>{q.question}</h3>
            {q.multiSelect && <div className="hint">Pick any that apply</div>}
            {q.options.map((o) => (
              <button key={o.label} className={`opt ${(picked[q.question] ?? []).includes(o.label) && !typed[q.question] ? 'on' : ''}`} onClick={() => pick(q, o.label)}>
                <span className={`rd ${q.multiSelect ? 'sq' : ''}`} />
                <div>
                  <b>{o.label}</b>
                  {o.description && <small>{o.description}</small>}
                </div>
              </button>
            ))}
            {!single && (
              <input className="q-other" placeholder="Or type an answer" value={typed[q.question] ?? ''} onChange={(e) => setTyped({ ...typed, [q.question]: e.target.value })} />
            )}
          </div>
        ))}
      </div>
      <div className="q-send">
        {single ? (
          <Composer
            placeholder="Or say something else…"
            sendLabel="Send"
            allowEmpty={ready}
            value={typed[questions[0].question] ?? ''}
            onChange={(t) => setTyped({ [questions[0].question]: t })}
            onSend={submit}
          />
        ) : (
          <Button variant="acc" className="q-submit" disabled={!ready} onClick={submit}>
            Send answers
          </Button>
        )}
      </div>
    </div>
  );
}
