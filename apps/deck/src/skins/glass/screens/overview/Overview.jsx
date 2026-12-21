import { PagesCard } from './PagesCard.jsx';
import { SettingsCard } from './SettingsCard.jsx';
import './overview.css';

export function Overview() {
  return (
    <div className="in ov">
      <PagesCard />
      <SettingsCard />
    </div>
  );
}
