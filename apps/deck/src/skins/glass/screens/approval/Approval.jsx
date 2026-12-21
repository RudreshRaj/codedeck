import { act, useTopic } from '../../../../app/hooks.js';
import { goBack, goTo } from '../../../../app/navigation.js';
import { Button, Card, Icon, Tile } from '../../ui/index.js';
import { PermissionRequest } from './PermissionRequest.jsx';
import { QuestionRequest } from './QuestionRequest.jsx';
import './approval.css';

const SHOWN = 2;

// Everything Claude is waiting on, oldest first: two at a time on a sheet, the rest counted on the tab above it
export function Approval() {
  const requests = useTopic('approvals')?.requests;
  if (!requests) return null;
  if (!requests.length) return <Nothing />;

  const shown = requests.slice(0, SHOWN);
  const rest = requests.length - shown.length;
  const decide = (id, decision) => act('approvals', 'answer', { id, decision });

  return (
    <div className="in ap-wrap">
      {rest > 0 && (
        <div className="peek">
          <span className="pdot" />
          Then: <b>{rest} more</b> waiting
        </div>
      )}
      <div className="sheet">
        <div className="sh-h">
          <Tile icon="shield" tone="a2" />
          <div>
            <h2>Claude needs you</h2>
            <p>
              {requests.length} request{requests.length === 1 ? '' : 's'} waiting
            </p>
          </div>
          <div className="r">
            <Button icon="term" small onClick={() => goTo('sessions', { session: shown[0].sessionId })}>
              Open session
            </Button>
            <Button small onClick={goBack}>
              Later
            </Button>
          </div>
        </div>
        <div className={`sh-g n${shown.length}`}>
          {shown.map((r) =>
            r.questions ? (
              <QuestionRequest key={r.id} request={r} decide={(d) => decide(r.id, d)} />
            ) : (
              <PermissionRequest key={r.id} request={r} decide={(d) => decide(r.id, d)} />
            ),
          )}
        </div>
      </div>
    </div>
  );
}

function Nothing() {
  return (
    <div className="in ap-none">
      <Card className="ap-none-card">
        <Icon name="shield" size="l" />
        <h2>Nothing waiting</h2>
        <p className="sub">When Claude asks to run something or has a question, it shows up here.</p>
      </Card>
    </div>
  );
}
