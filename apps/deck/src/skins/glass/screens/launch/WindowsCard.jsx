import { act, useTopic } from '../../../../app/hooks.js';
import { Card, CardHead, Tile } from '../../ui/index.js';

// The laptop's open windows, most recently used first; tapping one brings it forward on the laptop
export function WindowsCard({ onError }) {
  const data = useTopic('windows');
  const windows = data?.windows ?? [];
  const focus = async (address) => {
    const res = await act('windows', 'focus', { address });
    if (!res.ok) onError(res.error);
  };

  return (
    <Card className="rise d3 lk-wins">
      <CardHead icon="monitor" label="Windows on laptop">
        tap to focus
      </CardHead>
      <div className="rows scroll">
        {data?.ready && !windows.length && <div className="dim lk-empty">No windows open</div>}
        {windows.map((w) => (
          <button key={w.address} className={`win ${w.focused ? 'on' : ''}`} onClick={() => focus(w.address)}>
            {w.image && data.images?.[w.image] ? (
              <span className={`tile ${w.focused ? 'acc' : ''}`}>
                <img src={data.images[w.image]} alt="" />
              </span>
            ) : (
              <Tile icon="monitor" tone={w.focused ? 'acc' : ''} />
            )}
            <div className="t ell">
              {w.title}
              <small>
                {w.app}
                {w.workspace && ` · workspace ${w.workspace}`}
                {w.focused && ' · focused'}
              </small>
            </div>
          </button>
        ))}
      </div>
    </Card>
  );
}
