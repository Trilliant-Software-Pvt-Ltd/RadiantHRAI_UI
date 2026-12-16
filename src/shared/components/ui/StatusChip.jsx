const VARIANTS = new Set(['success', 'warning', 'info', 'neutral', 'ai', 'error', 'points']);

export function StatusChip({ children, variant = 'neutral', icon, className = '', ...props }) {
  const tone = VARIANTS.has(variant) ? variant : 'neutral';

  return (
    <span className={`status-chip status-chip--${tone} ${className}`.trim()} {...props}>
      {icon ? (
        <span className="status-chip__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
