import { useTopic } from '../../../../app/hooks.js';
import { WindowCard, WeeklyCard, ForecastCard } from './Limits.jsx';
import { TokensCard, DaysCard, HoursCard, ModelsCard, ProjectsCard, ActiveWindowCard } from './History.jsx';
import './usage.css';

// Limits come from Claude Code itself (status line); token counts from the session files on the laptop
export function Usage() {
  const limits = useTopic('limits');
  const usage = useTopic('usage');
  return (
    <div className="in usage">
      <WindowCard limits={limits} />
      <WeeklyCard limits={limits} />
      <ForecastCard limits={limits} />
      <TokensCard usage={usage} />
      <DaysCard usage={usage} />
      <HoursCard usage={usage} />
      <ModelsCard usage={usage} />
      <ProjectsCard usage={usage} />
      <ActiveWindowCard usage={usage} />
    </div>
  );
}
