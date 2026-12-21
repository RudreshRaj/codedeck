import { memo, useState } from 'react';
import { Icon, Markdown, Spinner } from '../../ui/index.js';

// The conversation as the user's messages and Claude's turns; a turn holds its replies, tool calls and notes
function group(items) {
  const blocks = [];
  for (const item of items) {
    if (item.kind === 'user') blocks.push({ kind: 'user', id: item.id, item });
    else {
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'claude') last.items.push(item);
      else blocks.push({ kind: 'claude', id: item.id, items: [item] });
    }
  }
  return blocks;
}

export function Messages({ items }) {
  return group(items).map((b) =>
    b.kind === 'user' ? (
      <div key={b.id} className="mu">
        {b.item.text}
        {b.item.images > 0 && <div className="mu-img">{b.item.images === 1 ? '1 image' : `${b.item.images} images`}</div>}
      </div>
    ) : (
      <Turn key={b.id} items={b.items} />
    ),
  );
}

// Tool calls in a row share one list
const Turn = memo(function Turn({ items }) {
  const parts = [];
  for (const item of items) {
    const last = parts[parts.length - 1];
    if (item.kind === 'tool' && last?.kind === 'tools') last.items.push(item);
    else parts.push(item.kind === 'tool' ? { kind: 'tools', id: item.id, items: [item] } : item);
  }
  return (
    <div className="mc">
      <div className="av">
        <Icon name="spark" />
      </div>
      <div className="mc-b">
        {parts.map((p) =>
          p.kind === 'assistant' ? (
            <Markdown key={p.id} text={p.text} />
          ) : p.kind === 'tools' ? (
            <div key={p.id} className="tools">
              {p.items.map((t) => (
                <Tool key={t.id} tool={t} />
              ))}
            </div>
          ) : (
            <div key={p.id} className={`cv-n ${p.tone === 'error' ? 'bad' : ''}`}>
              {p.text}
            </div>
          ),
        )}
      </div>
    </div>
  );
});

const lines = (s) => (s ? s.split('\n').length : 0);

function Tool({ tool: t }) {
  const [open, setOpen] = useState(false);
  const d = t.detail ?? {};
  const edit = d.new != null;
  const more = d.command || edit || t.result;
  return (
    <>
      <button className={`tool ${open ? 'open' : ''}`} onClick={() => more && setOpen(!open)}>
        {t.status === 'running' ? <Spinner /> : <Icon name={t.status === 'error' ? 'x' : 'check'} className={t.status === 'error' ? 'bad' : 'ok'} />}
        <span className="n">{t.name.replace(/^mcp__/, '').split('__').pop()}</span>
        <span className="a ell">{t.summary}</span>
        <span className="r">
          {t.status === 'running' ? 'running' : t.status === 'error' ? 'failed' : null}
          {edit && t.status !== 'running' && (
            <>
              <span className="plus">+{lines(d.new)}</span>
              {d.old ? <span className="minus">−{lines(d.old)}</span> : null}
            </>
          )}
          {more && <Icon name={open ? 'chevd' : 'chev'} size="s" />}
        </span>
      </button>
      {open && (
        <div className="diff">
          {d.command && <div className="dcmd">{d.command}</div>}
          {d.old?.split('\n').map((l, i) => (
            <div key={`o${i}`} className="del">
              <em>- {l}</em>
            </div>
          ))}
          {edit &&
            d.new.split('\n').map((l, i) => (
              <div key={`n${i}`} className="add">
                <em>+ {l}</em>
              </div>
            ))}
          {t.result && !edit && <div className="res">{t.result}</div>}
        </div>
      )}
    </>
  );
}
