import { setSetting, useSettings } from '../../../../app/settings.js';
import { Card, CardHead, Toggle } from '../../ui/index.js';

const RULES = [
  { key: 'approval', title: 'Claude needs me', detail: 'Banner, then Approval after 5 s' },
  { key: 'serverDown', title: 'A dev server crashes', detail: 'Banner, then Dev after 5 s' },
  { key: 'meeting', title: 'A meeting is starting', detail: 'Two minutes before, banner, then Planner' },
  { key: 'deploy', title: 'A deploy or check fails', detail: 'A webhook turns bad: banner, then Notifications' },
];

export function Rules() {
  const rules = useSettings()?.rules;
  return (
    <Card className="rise d2">
      <CardHead icon="bolt" label="When something happens" />
      {RULES.map((r) => (
        <div key={r.key} className="rule">
          <div className="t">
            {r.title}
            <small>{r.detail}</small>
          </div>
          <Toggle on={Boolean(rules?.[r.key])} label={r.title} onChange={(on) => setSetting(`rules.${r.key}`, on)} />
        </div>
      ))}
    </Card>
  );
}
