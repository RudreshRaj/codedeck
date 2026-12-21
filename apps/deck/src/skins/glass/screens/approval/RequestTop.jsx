import { useNow } from '../../../../app/hooks.js';
import { ago } from '../../../../app/time.js';
import { Pill } from '../../ui/index.js';

// Tool, project and session of a request, and how long it has waited
export function RequestTop({ request, label, tone }) {
  const now = useNow('minute');
  return (
    <div className="top">
      <Pill tone={tone}>{label}</Pill>
      {request.project && <b>{request.project}</b>}
      {request.session && <span className="ellip">· {request.session}</span>}
      <span className="tm num">{ago(request.createdAt, now)}</span>
    </div>
  );
}
