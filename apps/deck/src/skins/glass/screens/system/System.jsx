import { useTopic } from '../../../../app/hooks.js';
import { ChartFills } from './charts.jsx';
import { CpuCard } from './CpuCard.jsx';
import { NetworkCard, PingCard } from './NetworkCards.jsx';
import { DiskCard, GpuCard, MemoryCard } from './HardwareCards.jsx';
import { ProcessCard } from './ProcessCard.jsx';
import './system.css';

export function System({ active }) {
  const sys = useTopic('system');
  return (
    <div className="in sys">
      <ChartFills />
      <CpuCard sys={sys} />
      <NetworkCard sys={sys} />
      <PingCard active={active} />
      <GpuCard gpu={sys?.gpu} history={sys?.history.gpu} />
      <MemoryCard memory={sys?.memory} />
      <DiskCard disks={sys?.disks} io={sys?.io} />
      <ProcessCard active={active} sys={sys} />
    </div>
  );
}
