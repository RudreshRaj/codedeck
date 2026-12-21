import { icons } from './icons.js';

// size: undefined (20px), 's' (16), 'm' (24), 'l' (30)
export function Icon({ name, size, className = '', ...rest }) {
  const icon = icons[name];
  if (!icon) return null;
  return (
    <svg className={`ico ${size ?? ''} ${className}`} viewBox={icon.viewBox} aria-hidden="true" {...rest} dangerouslySetInnerHTML={{ __html: icon.body }} />
  );
}
