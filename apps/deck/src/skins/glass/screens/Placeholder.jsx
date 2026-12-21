import { Card, Icon } from '../ui/index.js';

// Shown for a page whose screen is not built yet
export function Placeholder({ icon, title }) {
  return (
    <div className="in placeholder">
      <Card className="placeholder-card">
        <Icon name={icon} size="l" />
        <h2>{title}</h2>
        <p className="sub">This page is being built.</p>
      </Card>
    </div>
  );
}
