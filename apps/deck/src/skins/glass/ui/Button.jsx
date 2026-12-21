import { Icon } from './Icon.jsx';

// variant: 'acc' | 'ghost' | 'bad'; small; icon-only when there are no children
export function Button({ variant, small, icon, children, className = '', ...rest }) {
  const iconOnly = icon && !children;
  return (
    <button className={`btn ${variant ?? ''} ${small ? 'sm' : ''} ${iconOnly ? 'icon' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={small ? 's' : undefined} />}
      {children}
    </button>
  );
}
