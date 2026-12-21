import { Icon } from './Icon.jsx';

export function Card({ className = '', flat, children, ...rest }) {
  return (
    <div className={`card ${flat ? 'flat' : ''} ${className}`} {...rest}>
      {children}
    </div>
  );
}

// A card's header row: label with icon on the left, anything on the right
export function CardHead({ icon, label, children }) {
  return (
    <div className="ch">
      <span className="lbl">
        {icon && <Icon name={icon} />}
        {label}
      </span>
      {children && <span className="meta">{children}</span>}
    </div>
  );
}
