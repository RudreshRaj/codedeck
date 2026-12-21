import { useDeviceBattery, useLatency } from '../../../app/device.js';
import { useNow, useTopic } from '../../../app/hooks.js';
import { goTo } from '../../../app/navigation.js';
import { Icon } from '../ui/index.js';

const clock = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });

export function StatusBar({ page }) {
  const info = useTopic('info');
  const sessions = useTopic('sessions')?.sessions ?? [];
  const latency = useLatency();
  const battery = useDeviceBattery();
  const now = useNow('minute');
  const needYou = sessions.filter((s) => s.live && s.status === 'approval').length;

  return (
    <div className="statusbar">
      <div className="link">
        <span className="d" />
        {info?.name ?? 'Laptop'}
        {latency != null && <span>linked · {latency} ms</span>}
      </div>
      <div className="sb-title">
        <Icon name={page.icon} />
        <span>{page.title}</span>
      </div>
      <div className="sb-right">
        {needYou > 0 && (
          <button className="pill a2" onClick={() => goTo('approval')}>
            <span className="pdot" />
            {needYou} need{needYou === 1 ? 's' : ''} you
          </button>
        )}
        {battery && (
          <span className="bat num">
            <Icon name={battery.charging ? 'bolt' : 'battery'} size="s" />
            {battery.level}%
          </span>
        )}
        <span className="num">{clock.format(now)}</span>
      </div>
    </div>
  );
}
