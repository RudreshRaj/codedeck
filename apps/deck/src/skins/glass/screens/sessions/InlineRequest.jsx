import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { goTo } from '../../../../app/navigation.js';
import { Button, Icon, Pill } from '../../ui/index.js';

// A request waiting in this session. Quick answers here; questions and a reasoned deny on the Approval page.
export function InlineRequest({ request: r }) {
  const [busy, setBusy] = useState(false);
  const decide = async (decision) => {
    setBusy(true);
    const res = await act('approvals', 'answer', { id: r.id, decision });
    if (!res.ok) setBusy(false);
  };

  return (
    <div className="apc">
      <div className="h">
        <Pill tone="a2" icon={r.questions ? 'chat' : 'shield'}>
          {r.questions ? 'Question' : 'Needs approval'}
        </Pill>
        {r.questions ? null : r.tool}
      </div>
      {r.questions ? (
        <div className="q">{r.questions[0].question}</div>
      ) : (
        <div className="cmd">
          {r.detail?.command ? <span className="p">$</span> : null}
          {r.detail?.command ?? r.summary}
        </div>
      )}
      <div className="b">
        {r.questions ? (
          <Button small variant="acc" onClick={() => goTo('approval')}>
            Answer
          </Button>
        ) : (
          <>
            <Button small variant="bad" disabled={busy} onClick={() => goTo('approval')}>
              Deny…
            </Button>
            {r.canAlways && (
              <Button small disabled={busy} onClick={() => decide('always')}>
                Always allow
              </Button>
            )}
            <Button small variant="acc" icon="check" disabled={busy} onClick={() => decide('allow')}>
              Allow
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
