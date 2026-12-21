import { act } from '../../../../app/hooks.js';
import { Card, CardHead, Toggle } from '../../ui/index.js';
import { timeLeft } from './timer.js';

const hm = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

// The laptop's do not disturb (swaync). Turned on during a running block, it goes off when the block ends.
export function DndCard({ dnd, session, receivedAt }) {
  if (!dnd) {
    return (
      <Card className="dnd rise d2">
        <CardHead icon="dnd" label="Do not disturb" />
      </Card>
    );
  }
  if (!dnd.available) {
    return (
      <Card className="dnd rise d2">
        <CardHead icon="dnd" label="Do not disturb" />
        <div className="sub">The laptop's notification service is not running.</div>
      </Card>
    );
  }
  const tied = dnd.on && session?.dndWithBlock && session.block;
  return (
    <Card className="dnd rise d2">
      <CardHead icon="dnd" label="Do not disturb">
        <Toggle on={dnd.on} label="Do not disturb" onChange={(on) => act('focus', 'dnd', { on })} />
      </CardHead>
      <div className="dnd-t">
        {!dnd.on && 'Off. Laptop notifications pop up as usual.'}
        {tied && session.block.running && (
          <>
            On until <b className="num">{hm(Date.now() + timeLeft(session.block, receivedAt))}</b>, when this block ends.
          </>
        )}
        {tied && !session.block.running && 'On until this block ends.'}
        {dnd.on && !tied && 'On until you turn it off.'}
      </div>
      {dnd.on && (
        <div className="sub dnd-s">
          <span className="num">{dnd.held}</span> {dnd.held === 1 ? 'notification' : 'notifications'} held · approvals still reach the deck
        </div>
      )}
    </Card>
  );
}
