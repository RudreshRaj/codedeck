import { useState } from 'react';
import { useTopic } from '../../../../app/hooks.js';
import { Spinner } from '../../ui/index.js';
import { TextInput } from './Sheet.jsx';

// The laptop's installed apps, searchable by name
export function AppPicker({ value, onChange }) {
  const apps = useTopic('launcher:apps')?.apps;
  const [query, setQuery] = useState('');
  if (!apps) return <Spinner />;
  const q = query.trim().toLowerCase();
  const shown = q ? apps.filter((a) => a.name.toLowerCase().includes(q)) : apps;

  return (
    <div className="lk-apps">
      <TextInput value={query} onChange={setQuery} placeholder={`Search ${apps.length} apps`} />
      <div className="lk-app-grid scroll">
        {shown.map((a) => (
          <button key={a.id} className={`lk-app ${a.id === value ? 'lk-on' : ''}`} onClick={() => onChange(a)}>
            {a.image ? <img src={a.image} alt="" /> : <span className="lk-noimg" />}
            <span className="ell">{a.name}</span>
          </button>
        ))}
        {!shown.length && <div className="dim">No app called “{query}”</div>}
      </div>
    </div>
  );
}
