import { useTopic } from '../../../../app/hooks.js';
import { goTo } from '../../../../app/navigation.js';
import { Bar, Card, CardHead, Icon } from '../../ui/index.js';

function uptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d ? `up ${d} d ${h} h` : h ? `up ${h} h ${m} min` : `up ${m} min`;
}

export function LaptopCard() {
  const s = useTopic('system');
  return (
    <Card className="vit rise d4" onClick={() => goTo('system')}>
      <CardHead icon="laptop" label="Laptop">
        {s?.uptime != null && uptime(s.uptime)}
      </CardHead>
      {s && (
        <div className="vg">
          {s.battery && (
            <Vital icon="bolt" name="Battery" value={s.battery.level} unit={`% · ${s.battery.charging ? 'charging' : 'on battery'}`} share={s.battery.level / 100} tone={s.battery.level <= 15 && !s.battery.charging ? 'bad' : 'ok'} />
          )}
          <Vital icon="cpu" name="CPU" value={s.cpu} unit="%" share={s.cpu / 100} tone={s.cpu >= 85 ? 'bad' : ''} />
          <Vital icon="mem" name="Memory" value={s.memory.used.toFixed(1)} unit={`/ ${Math.round(s.memory.total)} GB`} share={s.memory.used / s.memory.total} />
          {s.temp != null && <Vital icon="temp" name="Temp" value={s.temp} unit="°C" share={s.temp / 100} tone={s.temp >= 90 ? 'bad' : 'a2'} />}
        </div>
      )}
    </Card>
  );
}

function Vital({ icon, name, value, unit, share, tone }) {
  return (
    <div className="vi">
      <span className="k">
        <Icon name={icon} />
        {name}
      </span>
      <span className="v num">
        {value}
        <small>{unit}</small>
      </span>
      <Bar value={share} tone={tone} />
    </div>
  );
}
