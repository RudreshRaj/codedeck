import { Icon } from '../../ui/index.js';
import { useHold } from './useHold.js';

export const toneVar = (tone) => `var(--${tone})`;

// The square face of a key: an app icon, keycaps, a folder's preview or a glyph on a coloured tile
export function KeyFace({ k, images }) {
  if (k.caps) {
    return (
      <span className="caps">
        {k.caps.map((cap, i) => (
          <span key={i}>{cap}</span>
        ))}
      </span>
    );
  }
  if (k.type === 'folder') {
    return (
      <span className="g">
        {[0, 1, 2, 3].map((i) => {
          const p = k.preview[i];
          if (p?.image && images?.[p.image]) return <img key={i} src={images[p.image]} alt="" />;
          return <i key={i} style={{ background: p ? toneVar(p.tone) : 'var(--wash-2)' }} />;
        })}
      </span>
    );
  }
  if (k.image && images?.[k.image]) {
    return (
      <span className="g img">
        <img src={images[k.image]} alt="" />
      </span>
    );
  }
  return (
    <span className="g" style={{ '--c': toneVar(k.tone) }}>
      <Icon name={k.icon ?? 'keys'} />
    </span>
  );
}

export function Key({ k, images, busy, onPress, onHold }) {
  const hold = useHold(onPress, onHold);
  const classes = ['key', k.type === 'folder' && 'fold', k.focused && 'fcs', k.on && 'on', k.missing && 'gone', busy && 'pressed'];
  return (
    <button className={classes.filter(Boolean).join(' ')} {...hold}>
      {k.open && <span className="od" />}
      {k.badge && <span className="bd num">{k.badge > 99 ? '99+' : k.badge}</span>}
      <KeyFace k={k} images={images} />
      <span className={`l ${k.mono ? 'mono' : ''}`}>
        {k.label}
        {k.sub && <small>{k.sub}</small>}
      </span>
    </button>
  );
}

// Plain keys for the grid's own needs: the way out of a folder, and adding a key
export function PlainKey({ icon, label, sub, className = '', onPress }) {
  return (
    <button className={`key ${className}`} onClick={onPress}>
      <span className="g plain">
        <Icon name={icon} />
      </span>
      <span className="l">
        {label}
        {sub && <small>{sub}</small>}
      </span>
    </button>
  );
}
