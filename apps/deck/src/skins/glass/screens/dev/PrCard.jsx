import { act } from '../../../../app/hooks.js';
import { Button, Card, CardHead, Icon, Pill, Spinner } from '../../ui/index.js';

const SHOWN_CHECKS = 4;
const ORDER = { bad: 0, run: 1, ok: 2 };
const REVIEW = {
  APPROVED: ['approved', 'var(--ok)'],
  CHANGES_REQUESTED: ['changes requested', 'var(--warn)'],
  REVIEW_REQUIRED: ['review required', 'var(--subtext0)'],
};

export function PrCard({ prs }) {
  return (
    <Card className="prc rise d3">
      <CardHead icon="pr" label="Pull requests">
        {prs.at && `${prs.items.length} open`}
        {prs.busy ? <Spinner /> : <Button small icon="refresh" aria-label="Check again" onClick={() => act('dev', 'prs')} />}
      </CardHead>
      <div className="rows scroll card-list">
        {prs.items.map((pr) => (
          <PrRow key={pr.id} pr={pr} />
        ))}
        {prs.at && !prs.items.length && !prs.error && <div className="empty dim">No open pull requests.</div>}
        {prs.error && <div className="empty dim">{prs.error}</div>}
      </div>
    </Card>
  );
}

function PrRow({ pr }) {
  const checks = [...pr.checks].sort((a, b) => ORDER[a.state] - ORDER[b.state]);
  const failed = checks.filter((c) => c.state === 'bad').length;
  const review = REVIEW[pr.review];
  return (
    <button className="prr" onClick={() => act('dev', 'openPr', { id: pr.id })}>
      <div className="t ell">{pr.title}</div>
      <div className="cks">
        {checks.slice(0, SHOWN_CHECKS).map((c, i) => (
          <span key={i} className={`ck ${c.state}`} title={c.name}>
            {c.state === 'run' ? <i className="spin" /> : <Icon name={c.state === 'ok' ? 'check' : 'x'} />}
          </span>
        ))}
        {checks.length > SHOWN_CHECKS && <span className="dim num ck-more">+{checks.length - SHOWN_CHECKS}</span>}
      </div>
      <div className="m">
        <span className="num">#{pr.number}</span>
        <span className="ell">{pr.repo}</span>
        {pr.draft && <Pill style={{ height: 22 }}>draft</Pill>}
        {failed > 0 && <span style={{ color: 'var(--danger)' }}>{failed} failed</span>}
        {!failed && review && <span style={{ color: review[1] }}>{review[0]}</span>}
      </div>
    </button>
  );
}
