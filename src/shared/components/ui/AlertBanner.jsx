const VARIANTS = new Set(['ai', 'error', 'success', 'warning']);

export function AlertBanner({
  title,
  description,
  variant = 'info',
  icon,
  action,
  className = '',
  ...props
}) {
  const tone = VARIANTS.has(variant) ? variant : 'info';

  return (
    <div
      className={`alert-banner alert-banner--${tone} ${className}`.trim()}
      role={tone === 'error' ? 'alert' : 'status'}
      {...props}
    >
      {icon ? (
        <span className="alert-banner__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <div className="alert-banner__content">
        {title ? <strong className="alert-banner__title">{title}</strong> : null}
        {description ? <p className="alert-banner__description">{description}</p> : null}
      </div>
      {action ? <div className="alert-banner__action">{action}</div> : null}
    </div>
  );
}
