import { useLayoutEffect, useRef, useState } from 'react';
import { act, useTopic } from '../../../../app/hooks.js';
import { WHERE, shortModel } from '../../../../app/sessions.js';
import { Button, Card, Composer, Pill } from '../../ui/index.js';
import { Messages } from './Messages.jsx';
import { InlineRequest } from './InlineRequest.jsx';

const SLASH = ['compact', 'clear', 'context', 'review', 'cost'];

export function Conversation({ session }) {
  const topic = `session:${session.id}`;
  const data = useTopic(topic);
  const [text, setText] = useState('');
  const [note, setNote] = useState(null);
  const scroller = usePinnedScroll(data?.items);
  const busy = session.status === 'busy';
  const pending = data?.approvals ?? [];

  const show = async () => {
    const res = await act(topic, 'show');
    setNote(res.ok ? null : res.error);
  };

  return (
    <Card className="conv rise d1">
      <div className="cvh">
        <div className="cvh-t">
          <h2 className="ell">{session.title}</h2>
          <div className="m">
            <Pill>{session.project}</Pill>
            <Pill className="mono">
              {WHERE[session.where] ?? session.where}
              {session.branch ? ` · ${session.branch}` : ''}
            </Pill>
            {(data?.modelName || data?.model) && <Pill>{data.modelName ?? shortModel(data.model)}</Pill>}
            {data?.context != null && <Pill className="num">context {Math.round(data.context)}%</Pill>}
          </div>
        </div>
        {session.live && (
          <Button small icon="ext" onClick={show}>
            Open on laptop
          </Button>
        )}
      </div>
      {note && <div className="cv-note">{note}</div>}

      <div className="cvb scroll" ref={scroller.ref} onScroll={scroller.onScroll}>
        {!data && <div className="sub">Loading…</div>}
        {data && !data.items.length && <div className="sub">No messages yet.</div>}
        {data?.truncated && <div className="cv-earlier">Earlier messages are on the laptop</div>}
        {data && <Messages items={data.items} />}
        {busy && (
          <div className="cv-busy">
            <span />
            <span />
            <span />
          </div>
        )}
        {pending.map((r) => (
          <InlineRequest key={r.id} request={r} />
        ))}
      </div>

      <div className="cvf">
        {!session.live ? (
          <div className="cv-off sub">This session has ended</div>
        ) : !data?.canType ? (
          <div className="cv-off sub">{data?.typeReason ?? '…'}</div>
        ) : (
          <>
            <div className="slash">
              {SLASH.map((c) => (
                <button key={c} onClick={() => setText(`/${c} `)}>
                  <b>/</b>
                  {c}
                </button>
              ))}
            </div>
            <Composer
              placeholder={pending.length ? 'Answer the request above first' : busy ? 'Reply (sent when Claude finishes)' : 'Reply to Claude…'}
              disabled={pending.length > 0}
              value={text}
              onChange={setText}
              onSend={(t) => act(topic, 'send', { text: t })}
              onStop={busy ? () => act(topic, 'interrupt') : undefined}
            />
          </>
        )}
      </div>
    </Card>
  );
}

// Follows new messages while the view is at the bottom; leaves it alone when scrolled up to read
function usePinnedScroll(items) {
  const ref = useRef(null);
  const pinned = useRef(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !pinned.current) return;
    el.scrollTop = el.scrollHeight;
    const frame = requestAnimationFrame(() => (el.scrollTop = el.scrollHeight));
    return () => cancelAnimationFrame(frame);
  }, [items]);
  const onScroll = () => {
    const el = ref.current;
    pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  return { ref, onScroll };
}
