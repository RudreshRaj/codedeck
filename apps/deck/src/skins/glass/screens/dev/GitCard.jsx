import { useState } from 'react';
import { act, useNow } from '../../../../app/hooks.js';
import { Button, Card, CardHead, Icon, Spinner } from '../../ui/index.js';
import { ago } from './time.js';

export function GitCard({ git }) {
  const now = useNow().getTime();
  const [error, setError] = useState(null);
  return (
    <Card className="gitc rise d1">
      <CardHead icon="branch" label="Git">
        {git.at && `checked ${ago(git.at, now)}`}
        {git.busy ? <Spinner /> : <Button small icon="refresh" aria-label="Check again" onClick={() => act('dev', 'git')} />}
      </CardHead>
      <div className="rows scroll card-list">
        {git.repos.map((r) => (
          <RepoRow key={r.path} repo={r} onError={setError} />
        ))}
        {!git.repos.length && !git.busy && <div className="empty dim">No git repositories under ~/Desktop/Work or ~/Desktop/Personal.</div>}
      </div>
      {error && <div className="dev-error">{error}</div>}
    </Card>
  );
}

function RepoRow({ repo: r, onError }) {
  const [fetching, setFetching] = useState(false);
  const clean = !r.added && !r.modified && !r.deleted;
  const fetch = async () => {
    setFetching(true);
    const res = await act('dev', 'fetch', { path: r.path });
    setFetching(false);
    onError(res.ok ? null : `${r.name}: ${res.error}`);
  };
  return (
    <div className="git">
      <div className="n ell">
        {r.name}
        <small className="ell">
          <Icon name="branch" />
          {r.branch ?? 'detached'}
        </small>
      </div>
      <span className="chg">
        {clean && <span className="dim">clean</span>}
        {r.added > 0 && <span className="p">+{r.added}</span>}
        {r.modified > 0 && <span className="m">~{r.modified}</span>}
        {r.deleted > 0 && <span className="x">−{r.deleted}</span>}
      </span>
      <span className="ab num">
        {r.upstream ? (
          <>
            {r.ahead ? <b>↑{r.ahead}</b> : <span>↑0</span>}
            {r.behind ? <b style={{ color: 'var(--warn)' }}>↓{r.behind}</b> : <span>↓0</span>}
          </>
        ) : (
          <span>local</span>
        )}
      </span>
      {fetching ? (
        <span className="git-spin">
          <Spinner />
        </span>
      ) : (
        <Button small icon="down" aria-label="Fetch" disabled={!r.upstream} onClick={fetch} />
      )}
    </div>
  );
}
